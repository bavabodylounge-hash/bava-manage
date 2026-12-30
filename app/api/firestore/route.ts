/**
 * Firestore 서버 API - Firebase Admin SDK 사용
 * Admin SDK = 보안 규칙 무시 + App Check 무관
 */
import { NextRequest, NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebaseAdmin';
import { FieldValue } from 'firebase-admin/firestore';
import { loginRequired, roleOf } from '@/lib/requireSession';

const COLLECTIONS = ['bava_customers', 'bava_reports'];

function cleanUndefined(obj: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

export async function POST(req: NextRequest) {
  const role = roleOf(req);
  if (!role) return loginRequired();
  try {
    const body = await req.json() as {
      action: string;
      collection: string;
      docId?: string;
      data?: Record<string, unknown>;
      where?: { field: string; value: string };
    };
    const { action, collection, docId, data, where: w } = body;
    if (!COLLECTIONS.includes(collection)) return NextResponse.json({ error: 'unknown collection' }, { status: 400 });
    if (action === 'delete' && role !== 'owner') {
      return NextResponse.json({ error: '삭제는 대표 링크로 등록한 기기에서만 할 수 있어요.' }, { status: 403 });
    }
    const db = getAdminDb();

    switch (action) {
      case 'add': {
        if (!data) return NextResponse.json({ error: 'data required' }, { status: 400 });
        const ref = await db.collection(collection).add({
          ...cleanUndefined(data),
          createdAt: FieldValue.serverTimestamp(),
        });
        return NextResponse.json({ id: ref.id });
      }

      case 'get': {
        if (!docId) return NextResponse.json({ error: 'docId required' }, { status: 400 });
        const snap = await db.collection(collection).doc(docId).get();
        if (!snap.exists) return NextResponse.json({ error: 'not found' }, { status: 404 });
        return NextResponse.json({ id: snap.id, ...snap.data() });
      }

      case 'getAll': {
        const snap = await db.collection(collection).get();
        const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        return NextResponse.json({ docs });
      }

      case 'query': {
        if (!w) return NextResponse.json({ error: 'where required' }, { status: 400 });
        const snap = await db.collection(collection).where(w.field, '==', w.value).get();
        const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        return NextResponse.json({ docs });
      }

      case 'update': {
        if (!docId || !data) return NextResponse.json({ error: 'docId and data required' }, { status: 400 });
        await db.collection(collection).doc(docId).update(cleanUndefined(data));
        return NextResponse.json({ success: true });
      }

      case 'delete': {
        if (!docId) return NextResponse.json({ error: 'docId required' }, { status: 400 });
        await db.collection(collection).doc(docId).delete();
        return NextResponse.json({ success: true });
      }

      default:
        return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
    }
  } catch (err) {
    console.error('[/api/firestore]', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
