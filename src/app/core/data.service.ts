import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  addDoc,
  collection,
  query,
  where,
  orderBy,
  collectionData,
  Timestamp,
} from '@angular/fire/firestore';
import { Auth } from '@angular/fire/auth';
import { Observable, of } from 'rxjs';

export interface GameResult {
  uid: string;
  score: number;
  date: any; // Firestore Timestamp or Date
}

@Injectable({ providedIn: 'root' })
export class DataService {
  // AngularFire singletons via inject, no constructor needed
  private db = inject(Firestore);
  private auth = inject(Auth);

  async saveGame(score: number) {
    const uid = this.auth.currentUser?.uid;
    if (!uid) throw new Error('Not authenticated');
    const gamesRef = collection(this.db, 'games');
    // use server time via Timestamp.now for simplicity
    await addDoc(gamesRef, { uid, score, date: Timestamp.now() });
  }

  myGames(): Observable<GameResult[]> {
    const uid = this.auth.currentUser?.uid;
    // if user is not logged in, return empty list to avoid invalid query
    if (!uid) return of([]);
    const gamesRef = collection(this.db, 'games');
    const q = query(gamesRef, where('uid', '==', uid), orderBy('date', 'desc'));
    return collectionData(q, { idField: 'id' }) as unknown as Observable<GameResult[]>;
  }
}
