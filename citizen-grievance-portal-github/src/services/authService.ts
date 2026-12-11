import { auth, isFirebaseConfigured } from './firebase';
import { DepartmentType } from '../types';
import {
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';

export interface UserProfile {
  uid: string;
  name: string;
  phone?: string;
  email?: string;
  photoUrl?: string;
  provider?: 'phone' | 'email' | 'google' | 'guest';
  isSignedIn: boolean;
  role: 'citizen' | 'admin' | 'officer';
  department?: DepartmentType | 'All';
}

const CITIZEN_STORAGE_KEY = 'citizen_grievance_citizen_v2';
const OFFICER_STORAGE_KEY = 'citizen_grievance_officer_v2';

function getOrCreateGuestUid(): string {
  const key = 'citizen_grievance_device_uid';
  try {
    let uid = localStorage.getItem(key);
    if (!uid) {
      uid = 'guest_' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem(key, uid);
    }
    return uid;
  } catch {
    return 'guest_local';
  }
}

function createDefaultCitizen(): UserProfile {
  return {
    uid: getOrCreateGuestUid(),
    name: 'Guest Citizen',
    isSignedIn: false,
    role: 'citizen',
  };
}

class AuthService {
  private citizen: UserProfile = createDefaultCitizen();
  private officer: UserProfile | null = null;
  private listeners: Array<(user: UserProfile) => void> = [];

  constructor() {
    this.init();
  }

  private init() {
    try {
      // Remove legacy v1 hardcoded user if present
      localStorage.removeItem('citizen_grievance_user_v1');

      const storedCitizen = localStorage.getItem(CITIZEN_STORAGE_KEY);
      if (storedCitizen) {
        this.citizen = JSON.parse(storedCitizen);
      } else {
        this.citizen = createDefaultCitizen();
        this.saveCitizen();
      }

      const storedOfficer = localStorage.getItem(OFFICER_STORAGE_KEY);
      if (storedOfficer) {
        this.officer = JSON.parse(storedOfficer);
      }
    } catch {
      this.citizen = createDefaultCitizen();
      this.officer = null;
    }

    if (isFirebaseConfigured && auth) {
      onAuthStateChanged(auth, (fbUser) => {
        if (fbUser && !this.citizen.isSignedIn) {
          this.citizen = {
            ...this.citizen,
            uid: fbUser.uid,
          };
          this.saveCitizen();
        }
      });
    }
  }

  private saveCitizen() {
    try {
      localStorage.setItem(CITIZEN_STORAGE_KEY, JSON.stringify(this.citizen));
      this.notify();
    } catch (e) {
      console.warn('Citizen auth save failed:', e);
    }
  }

  private saveOfficer() {
    try {
      if (this.officer) {
        localStorage.setItem(OFFICER_STORAGE_KEY, JSON.stringify(this.officer));
      } else {
        localStorage.removeItem(OFFICER_STORAGE_KEY);
      }
      this.notify();
    } catch (e) {
      console.warn('Officer auth save failed:', e);
    }
  }

  private notify() {
    this.listeners.forEach((fn) => fn(this.citizen));
  }

  /** Returns the active citizen profile (never overwritten by Admin login) */
  public getUser(): UserProfile {
    return this.citizen;
  }

  public getOfficer(): UserProfile | null {
    return this.officer;
  }

  public subscribe(listener: (user: UserProfile) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  /** Sign in or register citizen profile using name + phone or email */
  public async loginAsCitizen(name: string, contact: string): Promise<UserProfile> {
    const cleanName = name.trim() || 'Citizen';
    const cleanContact = contact.trim();
    const isEmail = cleanContact.includes('@');

    const normalizedId = isEmail
      ? 'user_' + cleanContact.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 24)
      : 'user_' + (cleanContact.replace(/\D/g, '').slice(-10) || getOrCreateGuestUid());

    let uid = normalizedId;

    if (isFirebaseConfigured && auth && !auth.currentUser) {
      try {
        const cred = await signInAnonymously(auth);
        uid = cred.user.uid;
      } catch (e) {
        console.warn('Firebase anonymous auth notice:', e);
      }
    }

    this.citizen = {
      uid,
      name: cleanName,
      phone: isEmail ? undefined : cleanContact,
      email: isEmail ? cleanContact : undefined,
      isSignedIn: true,
      role: 'citizen',
    };

    this.saveCitizen();
    return this.citizen;
  }

  /** Sign in or register citizen with email & password (uses Firebase Auth if configured) */
  public async loginWithEmailPassword(
    email: string,
    password: string,
    name?: string,
    isRegister: boolean = false
  ): Promise<UserProfile> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name?.trim() || cleanEmail.split('@')[0] || 'Citizen';
    let uid = 'user_' + cleanEmail.replace(/[^a-z0-9]/g, '_').slice(0, 24);

    if (isFirebaseConfigured && auth) {
      if (isRegister) {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        if (cleanName) {
          await updateProfile(cred.user, { displayName: cleanName });
        }
        uid = cred.user.uid;
      } else {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        uid = cred.user.uid;
      }
    }

    this.citizen = {
      uid,
      name: cleanName,
      email: cleanEmail,
      provider: 'email',
      isSignedIn: true,
      role: 'citizen',
    };

    this.saveCitizen();
    return this.citizen;
  }

  /** Sign in with Google (uses Firebase GoogleAuthProvider popup when Firebase is configured) */
  public async loginWithGoogle(
    fallbackName?: string,
    fallbackEmail?: string
  ): Promise<UserProfile> {
    if (isFirebaseConfigured && auth) {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      const fbUser = cred.user;

      this.citizen = {
        uid: fbUser.uid,
        name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Google User',
        email: fbUser.email || undefined,
        photoUrl: fbUser.photoURL || undefined,
        provider: 'google',
        isSignedIn: true,
        role: 'citizen',
      };

      this.saveCitizen();
      return this.citizen;
    }

    // Local preview fallback when Firebase Auth keys are not configured yet
    const cleanEmail = (fallbackEmail || '').trim().toLowerCase();
    const cleanName =
      (fallbackName || '').trim() || cleanEmail.split('@')[0] || 'Google Citizen';
    const uid =
      'google_' +
      (cleanEmail
        ? cleanEmail.replace(/[^a-z0-9]/g, '_').slice(0, 24)
        : getOrCreateGuestUid());

    this.citizen = {
      uid,
      name: cleanName,
      email: cleanEmail || undefined,
      provider: 'google',
      isSignedIn: true,
      role: 'citizen',
    };

    this.saveCitizen();
    return this.citizen;
  }

  public logoutCitizen() {
    if (isFirebaseConfigured && auth && auth.currentUser) {
      signOut(auth).catch((e) => console.warn('Firebase signOut notice:', e));
    }
    this.citizen = createDefaultCitizen();
    this.saveCitizen();
  }

  /** Ensure an active Firebase Auth UID exists (anonymous session if citizen hasn't signed in) */
  public async ensureFirebaseCitizenSession(): Promise<string> {
    if (isFirebaseConfigured && auth) {
      if (auth.currentUser) {
        if (this.citizen.uid !== auth.currentUser.uid) {
          this.citizen = {
            ...this.citizen,
            uid: auth.currentUser.uid,
          };
          this.saveCitizen();
        }
        return auth.currentUser.uid;
      }

      try {
        const cred = await signInAnonymously(auth);
        this.citizen = {
          ...this.citizen,
          uid: cred.user.uid,
        };
        this.saveCitizen();
        return cred.user.uid;
      } catch (err) {
        console.warn('Firebase anonymous auth notice:', err);
      }
    }

    return this.citizen.uid;
  }

  public async loginAsAdmin(
    department: DepartmentType | 'All' = 'All',
    email: string = 'officer@municipal.gov.in',
    name: string = 'Municipal Nodal Officer',
    password?: string
  ): Promise<UserProfile> {
    let uid = 'admin_' + department.toLowerCase().replace(/\s+/g, '_');
    const cleanEmail = email.trim().toLowerCase() || 'officer@municipal.gov.in';
    let cleanName = name.trim() || 'Municipal Nodal Officer';

    if (isFirebaseConfigured && auth) {
      if (password && password.trim()) {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        uid = cred.user.uid;
        cleanName = cred.user.displayName || cleanName;
      } else if (auth.currentUser && auth.currentUser.email?.toLowerCase() === cleanEmail) {
        uid = auth.currentUser.uid;
      }
    }

    this.officer = {
      uid,
      name: cleanName,
      email: cleanEmail,
      isSignedIn: true,
      role: 'officer',
      department,
    };
    this.saveOfficer();
    return this.officer;
  }

  public async loginAdminWithGoogle(
    department: DepartmentType | 'All' = 'All'
  ): Promise<UserProfile> {
    if (isFirebaseConfigured && auth) {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      const fbUser = cred.user;

      this.officer = {
        uid: fbUser.uid,
        name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Department Officer',
        email: fbUser.email || undefined,
        photoUrl: fbUser.photoURL || undefined,
        provider: 'google',
        isSignedIn: true,
        role: 'officer',
        department,
      };
      this.saveOfficer();
      return this.officer;
    }

    return this.loginAsAdmin(department, 'officer@municipal.gov.in', 'Municipal Nodal Officer');
  }

  public logoutAdmin() {
    if (isFirebaseConfigured && auth && auth.currentUser) {
      signOut(auth).catch((e) => console.warn('Officer signOut notice:', e));
    }
    this.officer = null;
    this.saveOfficer();
  }
}

export const authService = new AuthService();
