import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import PageTitle from '../../Components/PageTitle'
import { read, write } from '../../Services/db'
import { TYPE_LABEL } from '../../Services/sessionService'

const parse = (id) => { const i=id.lastIndexOf('_'); return {slotId:id.slice(0,i),date:id.slice(i+1)} }
export default function Session() {
  const { id } = useParams()
  const [refresh,setRefresh]=useState(0)
  const data=useMemo(()=>{
    const {slotId,date}=parse(decodeURIComponent(id)); const slot=read('slots').find(x=>x.id===slotId)
    if(!slot) return null
    const course=read('courses').find(x=>x.id===slot.courseId)
    const rec=read('sessions').find(x=>x.id===decodeURIComponent(id))
    const students=read('students'); const enroll=read('enrollments').filter(e=>e.courseId===slot.courseId)
    const list=students.filter(st=>enroll.some(e=>e.studentId===st.id) && (slot.year===st.year) && (!slot.majors?.length||slot.majors.includes(st.major)))
    return {slot,date,course,rec,students:list,attendance:read('attendance').filter(a=>a.sessionId===decodeURIComponent(id))}
  },[id,refresh])
  const [late,setLate]=useState(15)
  const [code,setCode]=useState('')
  const [notice,setNotice]=useState(null)
  useEffect(()=>{if(data?.rec?.lateAfterMinutes)setLate(data.rec.lateAfterMinutes)},[data?.rec?.lateAfterMinutes])
  if(!data) return <div className="attendance-page"><PageTitle title="الجلسة غير موجودة"/><Link to="/sessions">العودة للكشوف</Link></div>
  const opened=data.rec?.status==='open'||data.rec?.status==='closed'
  const students=data.students
  function start(){const rows=read('sessions');const old=rows.find(x=>x.id===id);const next={id,slotId:data.slot.id,date:data.date,status:'open',lateAfterMinutes:Number(late),startedAt:new Date().toISOString()};write('sessions',[...rows.filter(x=>x.id!==id),{...old,...next}]);const attendance=read('attendance');const initial=students.map(s=>({id:`${id}|${s.id}`,sessionId:id,studentId:s.id,status:'pending',scannedAt:null}));write('attendance',[...attendance.filter(a=>a.sessionId!==id),...initial]);setRefresh(x=>x+1)}
  function scan(e){e.preventDefault();const value=code.trim();if(!value)return;const student=students.find(s=>s.universityCode===value||s.id===value);if(!student){setNotice({type:'bad',text:'الكود غير مسجل في هذه المادة'});return}const rows=read('attendance');const row=rows.find(a=>a.sessionId===id&&a.studentId===student.id);if(!row||row.status!=='pending'){setNotice({type:'bad',text:row?'الطالب ده اتسجل حضوره قبل كده':'الطالب غير مسجل في الجلسة'});return}const elapsed=(Date.now()-new Date(data.rec.startedAt).getTime())/60000;const status=elapsed>Number(data.rec.lateAfterMinutes)?'late':'present';write('attendance',rows.map(a=>a.id===row.id?{...a,status,scannedAt:new Date().toISOString()}:a));setNotice({type:'ok',text:`تم تسجيل ${student.name} — ${status==='late'?'متأخر':'حاضر'}`});setCode('');setRefresh(x=>x+1)}
  function close(){const rows=read('sessions');write('sessions',rows.map(s=>s.id===id?{...s,status:'closed',closedAt:new Date().toISOString()}:s));setRefresh(x=>x+1)}
  const counts={present:data.attendance.filter(a=>a.status==='present').length,late:data.attendance.filter(a=>a.status==='late').length,pending:data.attendance.filter(a=>a.status==='pending').length,absent:data.attendance.filter(a=>a.status==='absent').length}
  return <div className="attendance-page"><PageTitle title={`${data.course?.name||'الجلسة'}: ${TYPE_LABEL[data.slot.type]||''}`} subtitle={`${data.date} · الفرقة ${data.slot.year} · ${data.slot.room} · ${data.slot.from} - ${data.slot.to}`}/>
    {!opened&&<section className="attendance-panel"><div className="qr-symbol"><i className="bi bi-qr-code-scan"/></div><h2>الجلسة لسه ما اتفتحتش</h2><label className="form-label mt-3">حد التأخير (بالدقائق)</label><input className="form-control mx-auto" style={{maxWidth:240}} type="number" min="0" value={late} onChange={e=>setLate(e.target.value)}/><p className="text-muted mt-2">اللي يمسح بعد المدة دي من بداية الجلسة بيتسجل متأخر</p><button className="btn-navy w-100" onClick={start}>ابدأ الجلسة</button><p className="mt-3 mb-0">هيتم تسجيل حضور {students.length} طالب</p></section>}
    {opened&&<><div className="attendance-toolbar"><span className="live-badge">● {data.rec.status==='closed'?'الجلسة مغلقة':'الجلسة مفتوحة'}</span><button className="btn-outline-navy" onClick={close} disabled={data.rec.status==='closed'}>قفل الجلسة</button></div><div className="row g-3 my-2">{[['present','حاضر'],['late','متأخر'],['absent','غائب'],['pending','لم يُحسم']].map(([k,l])=><div className="col-6 col-md-3" key={k}><div className="attendance-stat"><b>{counts[k]}</b><span>{l}</span></div></div>)}</div><section className="attendance-panel"><h3>جاهز للمسح</h3><p>امسح QR الطالب أو اكتب الكود الجامعي يدويًا</p><form onSubmit={scan} className="d-flex gap-2"><input className="form-control" autoFocus value={code} onChange={e=>setCode(e.target.value)} placeholder="مرر الكارنيه على القارئ أو اكتب الكود"/><button className="btn-navy">تسجيل</button></form>{notice&&<div className={`alert mt-3 ${notice.type==='ok'?'alert-success':'alert-danger'}`}>{notice.text}</div>}</section><section className="attendance-panel mt-3"><h3>آخر العمليات / الطلاب</h3><div className="table-responsive"><table className="table align-middle"><thead><tr><th>الطالب</th><th>الكود الجامعي</th><th>الحالة</th><th>وقت المسح</th></tr></thead><tbody>{students.map(s=>{const a=data.attendance.find(x=>x.studentId===s.id);return <tr key={s.id}><td>{s.name}</td><td>{s.universityCode}</td><td>{({present:'حاضر',late:'متأخر',absent:'غائب',pending:'لم يُحسم'})[a?.status]||'—'}</td><td>{a?.scannedAt?new Date(a.scannedAt).toLocaleTimeString('ar-EG'):'—'}</td></tr>})}</tbody></table></div></section></>}
    <div className="mt-3"><Link to="/sessions" className="btn-outline-navy">العودة لكشوف الجلسات</Link></div></div>
}
