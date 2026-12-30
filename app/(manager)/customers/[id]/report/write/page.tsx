'use client';
import { Suspense, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import ReportEditor, { type Draft } from '@/components/report/ReportEditor';
import { createReport, getCustomer, loadCustomerReports, updateReport } from '@/lib/firestoreClient';
import { sendPhoto } from '@/lib/photo';
import { bodiesOf, carryOver, monthName, oldPhotos, programsOf } from '@/lib/report2';
import type { Customer, MonthlyReport } from '@/types';

const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
/** 월말 리포트라서, 다음 달 10일까지는 지난달 것을 쓰는 중으로 본다. */
const monthNow = () => { const d = new Date(); return ym(d.getDate() <= 10 ? new Date(d.getFullYear(), d.getMonth() - 1, 1) : d); };

function Write() {
  const { id } = useParams<{ id: string }>(), asked = useSearchParams().get('report');
  const [customer, setCustomer] = useState<Customer | null>(null), [reports, setReports] = useState<MonthlyReport[]>([]), [month, setMonth] = useState(''), [state, setState] = useState<'load' | 'ok' | 'bad'>('load');
  useEffect(() => {
    Promise.all([getCustomer(id), loadCustomerReports(id)]).then(([c, r]) => {
      setCustomer(c); setReports(r); setMonth(r.find(x => x.id === asked)?.reportMonth ?? monthNow()); setState(c ? 'ok' : 'bad');
    }, () => setState('bad'));
  }, [id, asked]);
  if (state === 'load') return <p role="status">불러오는 중이에요</p>;
  if (state === 'bad' || !customer) return <p role="alert">고객을 불러오지 못했어요. <Link href="/customers" className="underline">고객 목록으로 가기</Link></p>;

  const v2 = reports.filter(r => r.v2), mine = v2.find(r => r.reportMonth === month), last = v2.filter(r => r.reportMonth < month).at(-1), same = reports.filter(r => !r.v2 && r.reportMonth === month).at(-1);
  const pick = ({ weight, bodyFat, muscleMass, fatMass, visceral, bmr }: Partial<MonthlyReport>) => ({ weight, bodyFat, muscleMass, fatMass, visceral, bmr });
  const initial: Draft = mine ? { report: mine.v2!, body: pick(mine), slim: mine.slim ?? true, cautions: mine.cautions ?? [] }
    : { report: { ...carryOver(last?.v2), ...(last ? {} : { coach: customer.trainerName, ...oldPhotos(reports, month) }) }, body: same ? pick(same) : {}, slim: last?.slim ?? true, cautions: last?.cautions ?? [] };
  const save = async (d: Draft) => {
    const data = { customerId: id, customerName: customer.name, reportMonth: month, ...d.body, programs: programsOf(d.report), v2: d.report, slim: d.slim, cautions: d.cautions, personality: '', monthlyNote: '' };
    // 지운 숫자는 null로 보내야 저장된 값이 비워진다
    const blank = Object.fromEntries(Object.entries(pick(d.body)).map(([k, v]) => [k, v ?? null]));
    const key = mine?.id ?? await createReport(data);
    if (mine) await updateReport(mine.id, { ...data, ...blank } as Partial<MonthlyReport>);
    else setReports(r => [...r, { ...data, id: key, createdAt: '' }]);
    return `${window.location.origin}/share/${key}`;
  };
  return <div>
    <div className="max-w-[680px] mx-auto mb-4"><Link href={`/customers/${id}`} className="inline-flex items-center min-h-[44px] text-gray-600">← {customer.name}님 정보</Link>
      <h1 className="text-2xl font-bold text-gray-900">{customer.name}님 {monthName(month)} 리포트</h1>
      <label className="flex items-center gap-3 mt-2 text-gray-600">리포트 월<input type="month" value={month} onChange={e => e.target.value && setMonth(e.target.value)} className="min-h-[44px] px-3 border border-gray-400 rounded-lg bg-white text-base" /></label></div>
    {customer.notes && <p className="max-w-[680px] mx-auto mb-4 p-4 rounded-xl bg-amber-50 border border-amber-300 text-gray-800"><b className="block">특이사항 (고객에게 안 보여요)</b>{customer.notes}</p>}
    {same && !mine && <p className="max-w-[680px] mx-auto mb-4 p-4 rounded-xl bg-purple-50 border border-purple-300 text-gray-800">{monthName(month)} 리포트를 예전 양식으로 이미 썼어요. 고객에게 보냈다면 다시 쓰지 않아도 돼요. 새로 써도 예전 리포트는 그대로 남아요.</p>}
    <ReportEditor key={month} name={customer.name} month={month} history={bodiesOf(reports.filter(r => r.reportMonth !== month))} initial={initial} height={reports.findLast(r => r.height)?.height} male={customer.gender === 'male'}
      draftKey={`${id}:${month}`} send={sendPhoto} onSave={save} after={<Link href={`/customers/${id}`} className="block text-center underline mt-4 min-h-[44px]">{customer.name}님 정보로 돌아가기</Link>} />
  </div>;
}
export default function WritePage() {
  return <Suspense><Write /></Suspense>;
}
