import { Complaint, IssueType, DepartmentType, ComplaintStatus } from '../types';
import { db, isFirebaseConfigured } from './firebase';
import {
  collection,
  doc,
  setDoc,
  onSnapshot,
  query,
  orderBy,
  updateDoc,
} from 'firebase/firestore';

// Versioned key to start completely fresh with 0 complaints
const STORAGE_KEY = 'citizen_grievance_zero_complaints_v5';

// Empty initial state - ABSOLUTELY NO pre-registered complaints
const INITIAL_COMPLAINTS: Complaint[] = [];

function stripUndefined<T extends Record<string, any>>(obj: T): Record<string, any> {
  return Object.fromEntries(Object.entries(obj).filter(([, value]) => value !== undefined));
}

class ComplaintsService {
  private complaints: Complaint[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.init();
  }

  private init() {
    // Purge any old demo / mock records from all previous versions
    try {
      localStorage.removeItem('citizen_grievance_complaints_v1');
      localStorage.removeItem('citizen_grievance_complaints_v2');
      localStorage.removeItem('citizen_grievance_complaints_fresh_v3');
      localStorage.removeItem('citizen_grievance_empty_portal_v4');

      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.complaints = JSON.parse(stored);
      } else {
        this.complaints = [];
        this.save();
      }
    } catch {
      this.complaints = [];
    }

    // Connect Firestore realtime synchronization if configured
    if (isFirebaseConfigured && db) {
      try {
        const q = query(collection(db, 'complaints'), orderBy('createdAt', 'desc'));
        onSnapshot(q, (snapshot) => {
          if (!snapshot.empty) {
            const remoteComplaints: Complaint[] = [];
            snapshot.forEach((doc) => {
              remoteComplaints.push(doc.data() as Complaint);
            });
            this.complaints = remoteComplaints;
            this.save();
          } else {
            this.complaints = [];
            this.save();
          }
        });
      } catch (err) {
        console.warn('Firestore subscription notice:', err);
      }
    }
  }

  private save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.complaints));
      this.notify();
    } catch (e) {
      console.warn('Storage quota exceeded, trimming oldest cached photos:', e);
      // Preserve the newest complaint by dropping heavy base64 images from older records
      try {
        for (let i = this.complaints.length - 1; i >= 1; i--) {
          if (this.complaints[i].afterPhotoUrl?.startsWith('data:')) {
            this.complaints[i].afterPhotoUrl = undefined;
          }
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.complaints));
            this.notify();
            return;
          } catch {
            // keep trimming older records
          }
        }
        // Last resort: keep up to 3 most recent entries in localStorage while keeping all in memory
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.complaints.slice(0, 3)));
      } catch (innerErr) {
        console.warn('Storage save fallback warning:', innerErr);
      }
      this.notify();
    }
  }

  private notify() {
    this.listeners.forEach((listener) => listener());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getAll(): Complaint[] {
    return [...this.complaints].sort((a, b) => b.createdAt - a.createdAt);
  }

  public getById(id: string): Complaint | undefined {
    return this.complaints.find((c) => c.id === id);
  }

  public getByUserId(userId: string): Complaint[] {
    return this.complaints
      .filter((c) => c.userId === userId || userId === 'all')
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  // Generates CMP-0001 for the very first complaint!
  public getNextComplaintId(): string {
    const numbers = this.complaints
      .map((c) => {
        const match = c.id.match(/CMP-(\d+)/);
        return match ? parseInt(match[1], 10) : 0;
      })
      .filter((n) => !isNaN(n));
    const max = numbers.length > 0 ? Math.max(...numbers) : 0;
    const nextNum = max + 1;
    return `CMP-${String(nextNum).padStart(4, '0')}`;
  }

  public addComplaint(complaintData: Omit<Complaint, 'id' | 'createdAt' | 'updatedAt' | 'history'>): Complaint {
    const id = this.getNextComplaintId();
    const now = Date.now();
    const newComplaint: Complaint = {
      ...complaintData,
      id,
      createdAt: now,
      updatedAt: now,
      status: 'Assigned', // Auto-routes to department upon creation
      history: [
        {
          status: 'Submitted',
          timestamp: now,
          note: 'Complaint registered by citizen with geotagged photo.',
          updatedBy: 'Citizen'
        },
        {
          status: 'Assigned',
          timestamp: now + 500,
          note: `Automatically routed to ${
            complaintData.department.endsWith('Dept')
              ? complaintData.department
              : `${complaintData.department} Department`
          }.`,
          updatedBy: 'Municipal Routing System'
        }
      ]
    };

    this.complaints.unshift(newComplaint);
    this.save();

    // Persist to Firestore if configured (Spark free plan)
    if (isFirebaseConfigured && db) {
      try {
        setDoc(doc(db, 'complaints', id), stripUndefined(newComplaint)).catch((e) =>
          console.warn('Firestore write warning:', e)
        );
      } catch (err) {
        console.warn('Firestore write error:', err);
      }
    }

    return newComplaint;
  }

  public updateStatus(
    id: string,
    status: ComplaintStatus,
    note: string,
    afterPhotoUrl?: string,
    updatedBy: string = 'Department Officer'
  ): Complaint | null {
    const complaint = this.complaints.find((c) => c.id === id);
    if (!complaint) return null;

    complaint.status = status;
    complaint.updatedAt = Date.now();
    if (afterPhotoUrl) {
      complaint.afterPhotoUrl = afterPhotoUrl;
    }

    complaint.history.push({
      status,
      timestamp: Date.now(),
      note,
      updatedBy
    });

    this.save();

    // Sync update to Firestore if configured
    if (isFirebaseConfigured && db) {
      try {
        updateDoc(doc(db, 'complaints', id), {
          status,
          updatedAt: complaint.updatedAt,
          afterPhotoUrl: complaint.afterPhotoUrl || null,
          history: complaint.history,
        }).catch((e) => console.warn('Firestore update error:', e));
      } catch (err) {
        console.warn('Firestore sync error:', err);
      }
    }

    return complaint;
  }

  // Clear all complaints completely
  public clearAll() {
    this.complaints = [];
    this.save();
  }
}

export const complaintsService = new ComplaintsService();
