import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Stethoscope, Search, MapPin, Clock, X, CalendarCheck, CalendarClock,
  History, Pill, ClipboardList, Users, CalendarX2, ArrowRight, HeartPulse,
  ShieldCheck, Sparkles, CalendarPlus, FileHeart, Trash2, Check, Ban,
} from 'lucide-react';
import { api } from './api';
import { useApp } from './ctx';
import { iso, parse, fmtDate, fmtTime, when, or404, useLoad, Status, Loading, Note, Stat, Head, Calendar, Pulse } from './ui';

const DateBox = ({ d }) => <div className="datebox"><b>{parse(d).getDate()}</b><span>{parse(d).toLocaleDateString('en-IN', { month: 'short' })}</span></div>;
const count = (r) => (r.status === 'fulfilled' ? (r.value?.appointments?.length ?? r.value?.length ?? 0) : '–');
const TERMINAL_STATUSES = new Set(['CANCELLED', 'REJECTED', 'COMPLETED']);

function formatDoctorHeading(a) {
  if (a.doctor_name) return `Dr. ${a.doctor_name}`;
  return a.specialisation || a.medical_service || 'Doctor visit';
}

export function Overview() {
  const { user } = useApp();
  const { data, error, loading, reload } = useLoad(
    () => Promise.allSettled([
      api.getPatientAppointments('UPCOMING'),
      api.getPatientAppointments('HISTORY'),
      or404(api.getPatientPrescriptions()),
    ]),
    [],
  );
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const up = data?.[0].status === 'fulfilled'
    ? data[0].value.appointments.filter((a) => !TERMINAL_STATUSES.has(a.status))
    : [];
  const failed = data && data[0].status === 'rejected' ? data[0].reason : error;
  const [next] = up;
  const firstName = (user?.name || 'there').split(' ')[0];

  return (
    <div className="patient-dashboard">
      <header className="dashboard-welcome">
        <div>
          <div className="dashboard-kicker"><Sparkles size={15} /> YOUR PERSONAL CARE SPACE</div>
          <h1>{greet}, {firstName}<span className="welcome-wave">.</span></h1>
          <p>Keep track of your care and take your next step with confidence.</p>
        </div>
        <Link to="/doctors" className="btn dashboard-book"><CalendarPlus size={17} /> Book an appointment</Link>
      </header>

      <div className="dashboard-stats">
        <Stat icon={CalendarClock} tone="blue" value={loading ? '–' : failed ? '–' : up.length} label="Upcoming visits" />
        <Stat icon={History} tone="mint" value={loading ? '–' : count(data[1])} label="Past visits" />
        <Stat icon={Pill} tone="amber" value={loading ? '–' : count(data[2])} label="Active prescriptions" />
      </div>

      {loading ? <Loading /> : failed ? (
        <Note icon={CalendarX2} title="We could not load your appointments" text={failed.message} onRetry={reload} />
      ) : (
        <div className="dashboard-grid">
          <div className="dashboard-main">
            <section className={`next-visit-card${next ? '' : ' is-empty'}`}>
              <div className="next-visit-copy">
                <div className="next-visit-label"><span className="live-dot" /> {next ? 'YOUR NEXT APPOINTMENT' : 'YOUR CARE JOURNEY'}</div>
                <h2>{next ? `${when(next.appointment_date)}, ${fmtTime(next.appointment_time)}` : 'A good time to find care'}</h2>
                <p>
                  {next
                    ? `${formatDoctorHeading(next)}${next.specialisation && next.doctor_name ? ` · ${next.specialisation}` : ''} · ${fmtDate(next.appointment_date)}`
                    : 'Find the right specialist and choose a time that works for you.'}
                </p>
                {next && <div className="next-visit-meta"><span><CalendarCheck size={15} />{next.medical_service}</span><Status s={next.status} /></div>}
                <Link to={next ? '/appointments' : '/doctors'} className="next-visit-link">
                  {next ? 'View appointment details' : 'Explore doctors'} <ArrowRight size={16} />
                </Link>
              </div>
              <div className="next-visit-art" aria-hidden="true">
                <div className="visit-art-orbit visit-art-orbit-a" />
                <div className="visit-art-orbit visit-art-orbit-b" />
                <div className="visit-art-icon"><HeartPulse size={43} strokeWidth={1.5} /></div>
                <Pulse className="visit-art-pulse" />
                <span className="visit-art-check"><ShieldCheck size={16} /></span>
              </div>
            </section>

            <section className="dashboard-section">
              <div className="dashboard-section-head">
                <div><h2>Upcoming visits</h2><p>Your scheduled appointments at a glance.</p></div>
                <Link to="/appointments" className="dashboard-text-link">See all <ArrowRight size={15} /></Link>
              </div>
              {up.length === 0 ? (
                <div className="dashboard-empty">
                  <span className="dashboard-empty-icon"><CalendarCheck size={21} /></span>
                  <div><b>No upcoming visits</b><p>Your scheduled appointments will show up here.</p></div>
                  <Link to="/doctors" className="btn ghost">Find a doctor</Link>
                </div>
              ) : (
                <div className="dashboard-visit-list">
                  {up.slice(0, 4).map((a) => (
                    <div className="dashboard-visit" key={a.appointment_id}>
                      <DateBox d={a.appointment_date} />
                      <div className="dashboard-visit-info">
                        <h3>{formatDoctorHeading(a)}{a.specialisation && a.doctor_name ? ` · ${a.specialisation}` : ''}</h3>
                        <p>{a.medical_service} <span>·</span> {fmtTime(a.appointment_time)}</p>
                      </div>
                      <Status s={a.status} />
                      <Link to="/appointments" className="dashboard-visit-arrow" aria-label="View appointment"><ArrowRight size={17} /></Link>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="care-prompt">
              <span className="care-prompt-icon"><FileHeart size={20} /></span>
              <div><b>Your health records, together</b><p>Find visit summaries and prescriptions in your health records.</p></div>
              <Link to="/records" className="dashboard-text-link">View records <ArrowRight size={15} /></Link>
            </section>
          </div>

          <aside className="dashboard-aside">
            <section className="dashboard-panel calendar-panel">
              <div className="dashboard-section-head"><div><h2>Your calendar</h2><p>Appointments this month</p></div></div>
              <Calendar marked={new Set(up.map((a) => a.appointment_date))} />
              <div className="calendar-legend"><span /> Scheduled visit</div>
            </section>
            <section className="dashboard-panel specialty-panel">
              <div className="dashboard-section-head"><div><h2>Explore specialties</h2><p>Start with what you need.</p></div></div>
              <div className="specialty-list">
                {['Cardiology', 'Dermatology', 'Pediatrics', 'Neurology', 'Orthopedics'].map((s, i) => (
                  <Link key={s} to={`/doctors?q=${s}`} className="specialty-link">
                    <span className={`specialty-dot tone-${i}`}><Stethoscope size={15} /></span><span>{s}</span><ArrowRight size={15} />
                  </Link>
                ))}
              </div>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}

const SPECS = ['Cardiology', 'Dermatology', 'Pediatrics', 'Neurology', 'Orthopedics', 'General physician'];

export function Doctors() {
  const [sp] = useSearchParams();
  const [q, setQ] = useState(sp.get('q') || '');
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pick, setPick] = useState(null);

  const find = async (term) => {
    setBusy(true); setError('');
    try {
      const [bySpec, byName] = await Promise.allSettled([
        or404(api.searchDoctorsBySpecialisation(term)),
        or404(api.searchDoctors(term)),
      ]);
      if (bySpec.status === 'rejected' && byName.status === 'rejected') {
        throw bySpec.reason;
      }
      const combined = new Map();
      [
        ...(bySpec.status === 'fulfilled' ? bySpec.value : []),
        ...(byName.status === 'fulfilled' ? byName.value : []),
      ].forEach((doc) => combined.set(doc.doctor_id, doc));
      setRes(Array.from(combined.values()));
    } catch (e) { setError(e.message); setRes(null); } finally { setBusy(false); }
  };
  useEffect(() => { const t = sp.get('q'); if (t) { setQ(t); find(t); } }, [sp]);

  return (
    <>
      <Head title="Find a doctor" text="Search by speciality or doctor name, then pick a time." />
      <form className="finder" onSubmit={(e) => { e.preventDefault(); if (q.trim()) find(q.trim()); }}>
        <label className="tsearch"><Search size={18} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="For example, Cardiology" aria-label="Search doctors" /></label>
        <button className="btn" disabled={busy}>Search</button>
      </form>
      <div className="quick" style={{ marginBottom: '1.5rem' }}>{SPECS.map((s) => <button key={s} className="chip" onClick={() => { setQ(s); find(s); }}>{s}</button>)}</div>
      {error && <div className="err" role="alert" style={{ marginBottom: '1rem' }}>{error}</div>}
      {busy ? <Loading /> : res && (res.length === 0
        ? <Note icon={Users} title="No doctors found" text="Try another speciality or a shorter search term." />
        : <div className="grid2">{res.map((d) => (
            <article className="doc" key={d.doctor_id}>
              <div className="doc-top">
                <div className={`doc-av c${d.doctor_id % 5}`}><Stethoscope size={28} /></div>
                <div>
                  <h3>{d.doctor_name ? `Dr. ${d.doctor_name}` : d.specialisation}</h3>
                  <p className="muted">{d.doctor_name ? `${d.specialisation} · ${d.hospital_name}` : d.hospital_name}</p>
                </div>
              </div>
              <div className="facts"><span className="fact"><MapPin size={14} />{d.city}</span><span className="fact"><Clock size={14} />{d.experience} years</span></div>
              <div className="doc-foot"><div><b>₹{d.fees}</b><small>per consultation</small></div><button className="btn" onClick={() => setPick(d)}>Book visit</button></div>
            </article>))}</div>)}
      {pick && <Book doc={pick} onClose={() => setPick(null)} />}
    </>
  );
}

const SERVICES = ['General consultation', 'Follow-up', 'Health check-up', 'Second opinion'];

function SlotDrawer({ doctorId, title, subtitle, initialReason = '', extraFields = null, submitLabel, onSubmit, onClose }) {
  const days = Array.from({ length: 10 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  const [date, setDate] = useState(iso(days[0]));
  const [slots, setSlots] = useState(null);
  const [slot, setSlot] = useState('');
  const [reason, setReason] = useState(initialReason);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    setSlots(null); setSlot('');
    api.getAvailableSlots(doctorId, date).then(
      (r) => live && setSlots(r.available_slots),
      () => live && setSlots([]),
    );
    return () => { live = false; };
  }, [doctorId, date]);

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  const now = new Date();
  const future = (slots || []).filter((s) => date !== iso(now) || s.start_time > `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
  const groups = [['Morning', (h) => h < 12], ['Afternoon', (h) => h >= 12 && h < 17], ['Evening', (h) => h >= 17]];

  const handle = async () => {
    if (!slot) return setErr('Choose a time slot first.');
    setBusy(true); setErr('');
    try {
      await onSubmit({ date, slot, reason });
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-label={title}>
        <div className="drawer-body">
          <div className="doc-top" style={{ justifyContent: 'space-between' }}>
            <div className="doc-top">
              <div className={`doc-av c${doctorId % 5}`}><Stethoscope size={28} /></div>
              <div><h2>{title}</h2><p className="muted">{subtitle}</p></div>
            </div>
            <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
          </div>
          <div className="field"><span className="lbl">Choose a day</span>
            <div className="days">{days.map((d) => <button key={iso(d)} type="button" className="dchip" aria-pressed={date === iso(d)} onClick={() => setDate(iso(d))}><small>{d.toLocaleDateString('en-IN', { weekday: 'short' })}</small><b>{d.getDate()}</b></button>)}</div>
          </div>
          <div className="field"><span className="lbl">Available times</span>
            {slots === null ? <p className="muted">Checking availability…</p> : future.length === 0 ? <p className="muted">No times left on this day. Try another date.</p> : groups.map(([name, test]) => {
              const g = future.filter((s) => test(+s.start_time.split(':')[0]));
              return g.length > 0 && <div className="slot-group" key={name}><h4>{name}</h4><div className="slots">{g.map((s) => <button key={s.start_time} type="button" className="slot" aria-pressed={slot === s.start_time} onClick={() => setSlot(s.start_time)}>{fmtTime(s.start_time)}</button>)}</div></div>;
            })}
          </div>
          {extraFields}
          <div className="field"><label htmlFor="drawer-reason">Reason for visit</label><textarea id="drawer-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Symptoms or questions for the doctor" /></div>
        </div>
        <div className="drawer-foot">
          {err && <div className="err" role="alert">{err}</div>}
          <button className="btn lg" onClick={handle} disabled={busy}>{busy ? 'Saving…' : slot ? `${submitLabel} (${fmtDate(date)}, ${fmtTime(slot)})` : submitLabel}</button>
        </div>
      </aside>
    </>
  );
}

function Book({ doc, onClose }) {
  const { notify, profile } = useApp();
  const [service, setService] = useState(SERVICES[0]);

  if (profile === null) {
    return (
      <>
        <div className="scrim" onClick={onClose} />
        <aside className="drawer" role="dialog" aria-label="Complete profile">
          <div className="drawer-body">
            <div className="doc-top" style={{ justifyContent: 'space-between' }}>
              <h2>Complete your profile first</h2>
              <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
            </div>
            <div className="banner" style={{ margin: 0 }}>Doctors need your basic details before you book an appointment. <Link to="/profile">Go to profile</Link></div>
          </div>
        </aside>
      </>
    );
  }

  return (
    <SlotDrawer
      doctorId={doc.doctor_id}
      title={doc.doctor_name ? `Dr. ${doc.doctor_name}` : doc.specialisation}
      subtitle={`${doc.specialisation} · ${doc.hospital_name}, ${doc.city}`}
      submitLabel="Confirm booking"
      onClose={onClose}
      extraFields={(
        <div className="field">
          <span className="lbl">Type of visit</span>
          <div className="quick">
            {SERVICES.map((s) => (
              <button
                key={s}
                type="button"
                className="chip"
                aria-pressed={service === s}
                onClick={() => setService(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}
      onSubmit={async ({ date, slot, reason }) => {
        await api.bookAppointment({
          doctor_id: doc.doctor_id,
          appointment_date: date,
          appointment_time: slot,
          medical_service: service,
          reason: reason.trim() || service,
        });
        notify('Appointment booked');
        onClose();
      }}
    />
  );
}

function VisitItem({ a, onReload }) {
  const { notify } = useApp();
  const [rescheduling, setRescheduling] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = ['PENDING', 'CONFIRMED'].includes(a.status);

  const cancel = async () => {
    if (!window.confirm('Cancel this appointment?')) return;
    setBusy(true);
    try {
      await api.cancelPatientAppointment(a.appointment_id);
      notify('Appointment cancelled');
      onReload();
    } catch (e) {
      notify(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="item">
        <DateBox d={a.appointment_date} />
        <div>
          <h3>{formatDoctorHeading(a)}{a.specialisation && a.doctor_name ? ` · ${a.specialisation}` : ''}</h3>
          <p className="muted">
            {a.medical_service} at {fmtTime(a.appointment_time)}
            {a.hospital_name ? ` · ${a.hospital_name}` : ''}
          </p>
          {a.reason && <p className="muted" style={{ fontSize: '.82rem', marginTop: '.2rem' }}>{a.reason}</p>}
        </div>
        <div className="end">
          <Status s={a.status} />
          {active && (
            <>
              <button className="btn ghost sm" disabled={busy} onClick={() => setRescheduling(true)}>Reschedule</button>
              <button className="btn danger sm" disabled={busy} onClick={cancel}>Cancel</button>
            </>
          )}
        </div>
      </div>
      {rescheduling && (
        <SlotDrawer
          doctorId={a.doctor_id}
          title={`Reschedule · ${formatDoctorHeading(a)}`}
          subtitle={a.medical_service}
          initialReason={a.reason || ''}
          submitLabel="Save new time"
          onClose={() => setRescheduling(false)}
          onSubmit={async ({ date, slot, reason }) => {
            await api.rescheduleAppointment(a.appointment_id, {
              appointment_date: date,
              appointment_time: slot,
              ...(reason.trim() ? { reason: reason.trim() } : {}),
            });
            notify('Appointment rescheduled');
            setRescheduling(false);
            onReload();
          }}
        />
      )}
    </>
  );
}

export function Appointments() {
  const [tab, setTab] = useState('UPCOMING');
  const { data, error, loading, reload } = useLoad(() => api.getPatientAppointments(tab), [tab]);
  const list = data?.appointments || [];
  return (
    <>
      <Head title="Your visits" text="Everything you have booked, past and upcoming." />
      <div className="tabs">{[['UPCOMING', 'Upcoming'], ['HISTORY', 'History']].map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
      {loading ? <Loading /> : error ? <Note icon={CalendarX2} title="We could not load your visits" text={error.message} onRetry={reload} />
        : list.length === 0 ? <Note icon={CalendarCheck} title={tab === 'UPCOMING' ? 'Nothing coming up' : 'No past visits yet'} text="Find a doctor to book your first visit.">{tab === 'UPCOMING' && <Link to="/doctors" className="btn">Find a doctor</Link>}</Note>
        : <div className="items">{list.map((a) => <VisitItem key={a.appointment_id} a={a} onReload={reload} />)}</div>}
    </>
  );
}

function CreateRecordDrawer({ appointment, onCreated, onClose }) {
  const { notify } = useApp();
  const [form, setForm] = useState({ diagnosis: '', symptoms: '', clinical_notes: '', follow_up_date: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await api.createRecord(appointment.appointment_id, {
        diagnosis: form.diagnosis.trim(),
        symptoms: form.symptoms.trim(),
        clinical_notes: form.clinical_notes.trim() || null,
        follow_up_date: form.follow_up_date || null,
      });
      notify('Medical record saved');
      onCreated();
      onClose();
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <form className="drawer" role="dialog" aria-label="Create medical record" onSubmit={submit}>
        <div className="drawer-body">
          <div className="doc-top" style={{ justifyContent: 'space-between' }}>
            <div><h2>Visit summary</h2><p className="muted">{appointment.patient_name || `Patient #${appointment.patient_id}`} · {fmtDate(appointment.appointment_date)}</p></div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
          </div>
          <div className="field"><label htmlFor="rec-dx">Diagnosis</label><input id="rec-dx" required value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} /></div>
          <div className="field"><label htmlFor="rec-sx">Symptoms</label><textarea id="rec-sx" rows={2} required value={form.symptoms} onChange={(e) => setForm({ ...form, symptoms: e.target.value })} /></div>
          <div className="field"><label htmlFor="rec-notes">Clinical notes</label><textarea id="rec-notes" rows={3} value={form.clinical_notes} onChange={(e) => setForm({ ...form, clinical_notes: e.target.value })} /></div>
          <div className="field"><label htmlFor="rec-fu">Follow-up date</label><input id="rec-fu" type="date" value={form.follow_up_date} onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })} /></div>
        </div>
        <div className="drawer-foot">
          {err && <div className="err" role="alert">{err}</div>}
          <button className="btn lg" disabled={busy}>{busy ? 'Saving…' : 'Save medical record'}</button>
        </div>
      </form>
    </>
  );
}

function CreatePrescriptionDrawer({ record, onCreated, onClose }) {
  const { notify } = useApp();
  const [form, setForm] = useState({ medicine_name: '', dosage: '', frequency: '', duration: '', instructions: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await api.createPrescription(record.medical_record_id, {
        medicine_name: form.medicine_name.trim(),
        dosage: form.dosage.trim(),
        frequency: form.frequency.trim(),
        duration: form.duration.trim(),
        instructions: form.instructions.trim() || null,
      });
      notify('Prescription saved');
      onCreated();
      onClose();
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <form className="drawer" role="dialog" aria-label="Create prescription" onSubmit={submit}>
        <div className="drawer-body">
          <div className="doc-top" style={{ justifyContent: 'space-between' }}>
            <div><h2>Write prescription</h2><p className="muted">Record #{record.medical_record_id} · {record.diagnosis}</p></div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
          </div>
          <div className="field"><label htmlFor="rx-med">Medicine name</label><input id="rx-med" required value={form.medicine_name} onChange={(e) => setForm({ ...form, medicine_name: e.target.value })} /></div>
          <div className="field"><label htmlFor="rx-dose">Dosage</label><input id="rx-dose" required placeholder="e.g. 500mg" value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} /></div>
          <div className="field"><label htmlFor="rx-freq">Frequency</label><input id="rx-freq" required placeholder="e.g. Twice daily" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} /></div>
          <div className="field"><label htmlFor="rx-dur">Duration</label><input id="rx-dur" required placeholder="e.g. 5 days" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} /></div>
          <div className="field"><label htmlFor="rx-inst">Instructions</label><textarea id="rx-inst" rows={3} placeholder="Take after meals" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} /></div>
        </div>
        <div className="drawer-foot">
          {err && <div className="err" role="alert">{err}</div>}
          <button className="btn lg" disabled={busy}>{busy ? 'Saving…' : 'Issue prescription'}</button>
        </div>
      </form>
    </>
  );
}

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

function DoctorScheduleSection() {
  const { notify } = useApp();
  const recurring = useLoad(() => api.getRecurring(), []);
  const overrides = useLoad(() => api.getOverrides(), []);
  const [recForm, setRecForm] = useState({ day_of_week: 'MONDAY', start_time: '09:00', end_time: '17:00', slot_duration: '30' });
  const [ovrForm, setOvrForm] = useState({ date: iso(new Date()), is_available: true, start_time: '10:00', end_time: '14:00', slot_duration: '30' });
  const [busy, setBusy] = useState(false);

  const addRecurring = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createRecurring({ ...recForm, slot_duration: Number(recForm.slot_duration) });
      notify('Weekly availability added');
      recurring.reload();
    } catch (x) { notify(x.message); } finally { setBusy(false); }
  };

  const addOverride = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createOverride({
        date: ovrForm.date,
        is_available: ovrForm.is_available,
        start_time: ovrForm.is_available ? ovrForm.start_time : null,
        end_time: ovrForm.is_available ? ovrForm.end_time : null,
        slot_duration: ovrForm.is_available ? Number(ovrForm.slot_duration) : null,
      });
      notify('Date override saved');
      overrides.reload();
    } catch (x) { notify(x.message); } finally { setBusy(false); }
  };

  if (recurring.error?.status === 404 || overrides.error?.status === 404) {
    return <Note icon={Stethoscope} title="Create your doctor profile first" text="You need a doctor profile before opening bookable hours."><Link to="/profile" className="btn">Complete profile</Link></Note>;
  }

  return (
    <div className="cols" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' }}>
      <section className="stack">
        <div className="card">
          <div className="card-title"><h2>Weekly hours</h2></div>
          <form className="form" onSubmit={addRecurring} style={{ marginBottom: '1rem' }}>
            <div className="field full"><label htmlFor="rec-day">Day</label>
              <select id="rec-day" value={recForm.day_of_week} onChange={(e) => setRecForm({ ...recForm, day_of_week: e.target.value })}>
                {DAYS.map((d) => <option key={d} value={d}>{d[0] + d.slice(1).toLowerCase()}</option>)}
              </select>
            </div>
            <div className="field"><label htmlFor="rec-start">Start</label><input id="rec-start" type="time" required value={recForm.start_time} onChange={(e) => setRecForm({ ...recForm, start_time: e.target.value })} /></div>
            <div className="field"><label htmlFor="rec-end">End</label><input id="rec-end" type="time" required value={recForm.end_time} onChange={(e) => setRecForm({ ...recForm, end_time: e.target.value })} /></div>
            <div className="field full"><label htmlFor="rec-dur">Slot length (minutes)</label><input id="rec-dur" type="number" min="5" max="240" required value={recForm.slot_duration} onChange={(e) => setRecForm({ ...recForm, slot_duration: e.target.value })} /></div>
            <div className="full"><button className="btn" disabled={busy}>Add weekly window</button></div>
          </form>
          {recurring.loading ? <Loading /> : recurring.error ? <p className="err">{recurring.error.message}</p> : (
            <div className="items">
              {recurring.data.length === 0 ? <p className="muted">No recurring weekly windows configured yet.</p> : recurring.data.map((r) => (
                <div className="item" key={r.id}>
                  <div><b>{r.day_of_week}</b><p className="muted">{fmtTime(r.start_time)} – {fmtTime(r.end_time)} ({r.slot_duration} min)</p></div>
                  <button className="icon-btn" aria-label="Remove window" onClick={async () => { try { await api.deleteRecurring(r.id); notify('Window removed'); recurring.reload(); } catch (x) { notify(x.message); } }}><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="stack">
        <div className="card">
          <div className="card-title"><h2>Date overrides</h2></div>
          <form className="form" onSubmit={addOverride} style={{ marginBottom: '1rem' }}>
            <div className="field"><label htmlFor="ovr-date">Date</label><input id="ovr-date" type="date" required value={ovrForm.date} onChange={(e) => setOvrForm({ ...ovrForm, date: e.target.value })} /></div>
            <div className="field"><label htmlFor="ovr-avail">Availability</label>
              <select id="ovr-avail" value={String(ovrForm.is_available)} onChange={(e) => setOvrForm({ ...ovrForm, is_available: e.target.value === 'true' })}>
                <option value="true">Custom hours</option>
                <option value="false">Day off (unavailable)</option>
              </select>
            </div>
            {ovrForm.is_available && (
              <>
                <div className="field"><label htmlFor="ovr-start">Start</label><input id="ovr-start" type="time" required value={ovrForm.start_time} onChange={(e) => setOvrForm({ ...ovrForm, start_time: e.target.value })} /></div>
                <div className="field"><label htmlFor="ovr-end">End</label><input id="ovr-end" type="time" required value={ovrForm.end_time} onChange={(e) => setOvrForm({ ...ovrForm, end_time: e.target.value })} /></div>
                <div className="field full"><label htmlFor="ovr-dur">Slot length (minutes)</label><input id="ovr-dur" type="number" min="5" max="240" required value={ovrForm.slot_duration} onChange={(e) => setOvrForm({ ...ovrForm, slot_duration: e.target.value })} /></div>
              </>
            )}
            <div className="full"><button className="btn" disabled={busy}>Save override</button></div>
          </form>
          {overrides.loading ? <Loading /> : overrides.error ? <p className="err">{overrides.error.message}</p> : (
            <div className="items">
              {overrides.data.length === 0 ? <p className="muted">No date overrides configured.</p> : overrides.data.map((o) => (
                <div className="item" key={o.id}>
                  <div><b>{fmtDate(o.date)}</b><p className="muted">{o.is_available ? `${fmtTime(o.start_time)} – ${fmtTime(o.end_time)} (${o.slot_duration} min)` : 'Unavailable (Day off)'}</p></div>
                  <button className="icon-btn" aria-label="Remove override" onClick={async () => { try { await api.deleteOverride(o.id); notify('Override removed'); overrides.reload(); } catch (x) { notify(x.message); } }}><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export function DoctorHome() {
  const { notify } = useApp();
  const [section, setSection] = useState('APPOINTMENTS');
  const [filter, setFilter] = useState('ALL');
  const { data, error, loading, reload } = useLoad(() => api.getDoctorAppointments(), []);
  const records = useLoad(() => or404(api.getDoctorRecords()), []);
  const prescriptions = useLoad(() => or404(api.getDoctorPrescriptions()), []);
  const [recordAppt, setRecordAppt] = useState(null);
  const [rxRecord, setRxRecord] = useState(null);

  const all = data?.appointments || [];
  const list = all.filter((a) => filter === 'ALL' || a.status === filter);
  const recordByApptId = new Set((records.data || []).map((r) => r.appointment_id));
  const rxByRecordId = new Set((prescriptions.data || []).map((p) => p.medical_record_id));

  const setStatus = async (id, nextStatus, label) => {
    try {
      await api.updateAppointmentStatus(id, nextStatus);
      notify(`Appointment ${label}`);
      reload();
    } catch (e) { notify(e.message); }
  };

  const cancel = async (id) => {
    if (!window.confirm('Cancel this confirmed appointment?')) return;
    try { await api.cancelDoctorAppointment(id); notify('Appointment cancelled'); reload(); } catch (e) { notify(e.message); }
  };

  return (
    <>
      <Head title="Doctor workspace" text="Manage patient appointments, clinic hours and visit records." />
      <div className="tabs">
        {[['APPOINTMENTS', 'Appointments'], ['SCHEDULE', 'Schedule & hours'], ['RECORDS', 'Records & prescriptions']].map(([k, l]) => (
          <button key={k} aria-pressed={section === k} onClick={() => setSection(k)}>{l}</button>
        ))}
      </div>

      {section === 'SCHEDULE' ? (
        <DoctorScheduleSection />
      ) : section === 'RECORDS' ? (
        <div className="cols" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' }}>
          <section>
            <div className="card-title"><h2>Medical records</h2></div>
            {records.loading ? <Loading /> : records.error ? <Note icon={ClipboardList} title="Could not load records" text={records.error.message} onRetry={records.reload} />
              : records.data.length === 0 ? <Note icon={ClipboardList} title="No records yet" text="Complete an appointment and add a visit summary from Appointments." />
              : <div className="items">{records.data.map((r) => (
                  <div className="card rec" key={r.medical_record_id}>
                    <div className="card-title" style={{ marginBottom: '.2rem' }}>
                      <h3>{r.diagnosis}</h3>
                      {!rxByRecordId.has(r.medical_record_id) && (
                        <button className="btn ghost sm" onClick={() => setRxRecord(r)}>Add Rx</button>
                      )}
                    </div>
                    <p className="muted">Appointment #{r.appointment_id} · Symptoms: {r.symptoms}</p>
                    {r.clinical_notes && <p>{r.clinical_notes}</p>}
                    {r.follow_up_date && <span className="fact" style={{ justifySelf: 'start' }}>Follow-up {fmtDate(r.follow_up_date)}</span>}
                  </div>
                ))}</div>}
          </section>
          <section>
            <div className="card-title"><h2>Prescriptions</h2></div>
            {prescriptions.loading ? <Loading /> : prescriptions.error ? <Note icon={Pill} title="Could not load prescriptions" text={prescriptions.error.message} onRetry={prescriptions.reload} />
              : prescriptions.data.length === 0 ? <Note icon={Pill} title="No prescriptions yet" text="Add a prescription to any medical record." />
              : <div className="items">{prescriptions.data.map((p) => (
                  <div className="card rec" key={p.prescription_id}>
                    <h3>{p.medicine_name}</h3>
                    <p className="muted">{p.dosage}, {p.frequency}, for {p.duration}</p>
                    {p.instructions && <p>{p.instructions}</p>}
                  </div>
                ))}</div>}
          </section>
        </div>
      ) : (
        <>
          <div className="stats" style={{ marginBottom: '1.5rem' }}>
            <Stat icon={CalendarClock} tone="blue" value={all.filter((a) => a.appointment_date === iso(new Date()) && !TERMINAL_STATUSES.has(a.status)).length} label="Today" />
            <Stat icon={ClipboardList} tone="amber" value={all.filter((a) => a.status === 'PENDING').length} label="Pending" />
            <Stat icon={Users} tone="mint" value={all.length} label="Total bookings" />
          </div>
          <div className="tabs">{[['ALL', 'All'], ['PENDING', 'Pending'], ['CONFIRMED', 'Confirmed'], ['COMPLETED', 'Completed'], ['CANCELLED', 'Cancelled'], ['REJECTED', 'Rejected']].map(([k, l]) => <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}</div>
          {loading ? <Loading /> : error ? <Note icon={CalendarX2} title="We could not load appointments" text={error.message} onRetry={reload} />
            : list.length === 0 ? <Note icon={CalendarCheck} title="No appointments here" text="New bookings will appear as patients schedule with you." />
            : <div className="items">{list.map((a) => (
                <div className="item" key={a.appointment_id}>
                  <DateBox d={a.appointment_date} />
                  <div>
                    <h3>{a.patient_name || `Patient #${a.patient_id}`} · {a.medical_service}</h3>
                    <p className="muted">{fmtTime(a.appointment_time)} · {a.reason}</p>
                  </div>
                  <div className="end">
                    <Status s={a.status} />
                    {a.status === 'PENDING' && (
                      <>
                        <button className="btn sm" onClick={() => setStatus(a.appointment_id, 'CONFIRMED', 'confirmed')}><Check size={14} /> Confirm</button>
                        <button className="btn danger sm" onClick={() => setStatus(a.appointment_id, 'REJECTED', 'rejected')}><Ban size={14} /> Reject</button>
                      </>
                    )}
                    {a.status === 'CONFIRMED' && (
                      <>
                        <button className="btn sm" onClick={() => setStatus(a.appointment_id, 'COMPLETED', 'completed')}>Complete</button>
                        <button className="btn danger sm" onClick={() => cancel(a.appointment_id)}>Cancel</button>
                      </>
                    )}
                    {a.status === 'COMPLETED' && !recordByApptId.has(a.appointment_id) && (
                      <button className="btn ghost sm" onClick={() => setRecordAppt(a)}>Add record</button>
                    )}
                  </div>
                </div>
              ))}</div>}
        </>
      )}

      {recordAppt && <CreateRecordDrawer appointment={recordAppt} onCreated={records.reload} onClose={() => setRecordAppt(null)} />}
      {rxRecord && <CreatePrescriptionDrawer record={rxRecord} onCreated={prescriptions.reload} onClose={() => setRxRecord(null)} />}
    </>
  );
}

export function Records() {
  const recs = useLoad(() => or404(api.getPatientRecords()), []);
  const rx = useLoad(() => or404(api.getPatientPrescriptions()), []);
  return (
    <>
      <Head title="Health records" text="Diagnoses, notes and prescriptions from your doctors." />
      <div className="cols" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' }}>
        <section>
          <div className="card-title"><h2>Visit summaries</h2></div>
          {recs.loading ? <Loading /> : recs.error ? <Note icon={ClipboardList} title="We could not load your records" text={recs.error.message} onRetry={recs.reload} />
            : recs.data.length === 0 ? <Note icon={ClipboardList} title="No records yet" text="Summaries appear after a doctor completes a visit." />
            : <div className="items">{recs.data.map((r) => (
                <div className="card rec" key={r.medical_record_id}>
                  <div className="ico blue"><ClipboardList size={20} /></div>
                  <h3>{r.diagnosis}</h3>
                  <p className="muted">Symptoms: {r.symptoms}</p>
                  {r.clinical_notes && <p>{r.clinical_notes}</p>}
                  {r.follow_up_date && <span className="fact" style={{ justifySelf: 'start' }}>Follow-up {fmtDate(r.follow_up_date)}</span>}
                </div>
              ))}</div>}
        </section>
        <section>
          <div className="card-title"><h2>Prescriptions</h2></div>
          {rx.loading ? <Loading /> : rx.error ? <Note icon={Pill} title="We could not load your prescriptions" text={rx.error.message} onRetry={rx.reload} />
            : rx.data.length === 0 ? <Note icon={Pill} title="No prescriptions" text="Medicines your doctor prescribes will be listed here." />
            : <div className="items">{rx.data.map((p) => (
                <div className="card rec" key={p.prescription_id}>
                  <div className="ico amber"><Pill size={20} /></div>
                  <h3>{p.medicine_name}</h3>
                  <p className="muted">{p.dosage}, {p.frequency}, for {p.duration}</p>
                  {p.instructions && <p>{p.instructions}</p>}
                </div>
              ))}</div>}
        </section>
      </div>
    </>
  );
}

const FIELDS = {
  Patient: [['age', 'Age', 'number'], ['gender', 'Gender', ['Male', 'Female', 'Other']], ['blood_group', 'Blood group', ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']], ['phone_number', 'Phone number', 'tel'], ['address', 'Address', 'textarea']],
  Doctor: [['specialisation', 'Specialisation', 'text'], ['experience', 'Years of experience', 'number'], ['fees', 'Consultation fee (₹)', 'number'], ['city', 'City', 'text'], ['hospital_name', 'Hospital or clinic', 'text'], ['license_number', 'Professional license number', 'text'], ['bio', 'About you', 'textarea']],
};

export function Profile() {
  const { user, profile, loadProfile, notify } = useApp();
  const fields = FIELDS[user.role] || [];
  const [f, setF] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setF(profile || {}); }, [profile]);

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    const body = {};
    fields.forEach(([k, , t]) => {
      const v = f[k] ?? '';
      body[k] = t === 'number' ? (k === 'fees' ? parseFloat(v) : parseInt(v, 10)) : v;
    });
    try {
      if (profile) await api.updateProfile(user.role, body);
      else await api.createProfile(user.role, body);
      await loadProfile();
      notify('Profile saved');
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  return (
    <>
      <Head title="Your profile" text={user.role === 'Doctor' ? 'This is what patients see when they search for you.' : 'Doctors use this to prepare for your visit.'} />
      {user.role === 'Doctor' && profile && (
        <div className={`verification-banner ${profile.verification_status === 'VERIFIED' ? 'verified' : ''}`}>
          <ShieldCheck size={19} />
          <div><b>{profile.verification_status === 'VERIFIED' ? 'Your profile is verified' : profile.verification_status === 'REJECTED' ? 'Your profile needs an update' : 'Your profile is under review'}</b><p>{profile.verification_status === 'VERIFIED' ? 'Patients can find your profile and book appointments.' : profile.verification_status === 'REJECTED' ? 'Update your professional details and save your profile to submit it for review again.' : 'Add your professional license number. An administrator must review and approve your profile before patients can find or book you.'}</p></div>
        </div>
      )}
      <div className="profile">
        <div className="card who"><div className="avatar">{user?.name?.[0]?.toUpperCase() || '?'}</div><h2>{user.name}</h2><p className="muted">{user.email}</p><span className="pill"><i />{user.role}</span></div>
        <form className="card form" onSubmit={submit}>
          {fields.map(([k, label, type]) => (
            <div className={`field${type === 'textarea' ? ' full' : ''}`} key={k}>
              <label htmlFor={k}>{label}</label>
              {Array.isArray(type) ? <select id={k} required value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })}><option value="" disabled>Select</option>{type.map((o) => <option key={o}>{o}</option>)}</select>
                : type === 'textarea' ? <textarea id={k} rows={3} required value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
                : <input id={k} type={type} required min={k === 'fees' ? 0.01 : type === 'number' ? 0 : undefined} step={k === 'fees' ? '0.01' : undefined} value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} />}
            </div>
          ))}
          {err && <div className="err full" role="alert">{err}</div>}
          <div className="full"><button className="btn lg" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button></div>
        </form>
      </div>
    </>
  );
}

const EMPTY_DOCTOR_FORM = {
  specialisation: '',
  experience: '',
  fees: '',
  city: '',
  hospital_name: '',
  license_number: '',
  bio: '',
};

export function AddDoctorProfile() {
  const { notify } = useApp();
  const [tab, setTab] = useState('REVIEWS');
  const pending = useLoad(() => api.getPendingDoctorReviews(), []);
  const { data: accounts, error: loadError, loading, reload } = useLoad(() => api.getAdminDoctorAccounts(), []);
  const [accountId, setAccountId] = useState('');
  const [form, setForm] = useState(EMPTY_DOCTOR_FORM);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const review = async (doctorId, decision) => {
    try {
      await api.reviewDoctorProfile(doctorId, decision);
      notify(`Doctor ${decision === 'VERIFIED' ? 'approved' : 'rejected'}`);
      pending.reload();
    } catch (e) { notify(e.message); }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.createDoctorProfileForAccount(Number(accountId), {
        ...form,
        experience: Number(form.experience),
        fees: Number(form.fees),
      });
      setForm(EMPTY_DOCTOR_FORM);
      setAccountId('');
      notify('Doctor profile created and submitted for verification');
      reload();
      pending.reload();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Head title="Doctor administration" text="Review pending doctor licenses and configure profiles for doctor accounts." />
      <div className="tabs">
        {[['REVIEWS', 'Pending verification'], ['SETUP', 'Add doctor profile']].map(([k, l]) => (
          <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'REVIEWS' ? (
        pending.loading ? <Loading /> : pending.error ? (
          <Note icon={ShieldCheck} title="Pending reviews could not be loaded" text={pending.error.message} onRetry={pending.reload} />
        ) : pending.data.length === 0 ? (
          <Note icon={ShieldCheck} title="No pending verifications" text="All submitted doctor profiles have been reviewed." onRetry={pending.reload} />
        ) : (
          <div className="items">
            {pending.data.map((d) => (
              <div className="item" key={d.doctor_id}>
                <div className="ico blue"><Stethoscope size={20} /></div>
                <div>
                  <h3>Dr. {d.doctor_name} · {d.specialisation}</h3>
                  <p className="muted">{d.doctor_email} · {d.hospital_name}, {d.city}</p>
                  <p className="muted" style={{ fontSize: '.8rem' }}>License: {d.license_number || 'Not provided'}</p>
                </div>
                <div className="end">
                  <button className="btn sm" onClick={() => review(d.doctor_id, 'VERIFIED')}><Check size={14} /> Approve</button>
                  <button className="btn danger sm" onClick={() => review(d.doctor_id, 'REJECTED')}><Ban size={14} /> Reject</button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        loading ? <Loading /> : loadError ? (
          <Note icon={ShieldCheck} title="Doctor accounts could not be loaded" text={loadError.message} onRetry={reload} />
        ) : accounts.length === 0 ? (
          <Note icon={Stethoscope} title="No doctor accounts need a profile" text="Create or register a Doctor account first. It will appear here once it has no profile." onRetry={reload} />
        ) : (
          <form className="card form admin-doctor-form" onSubmit={submit}>
            <div className="field full">
              <label htmlFor="doctor-account">Existing doctor account</label>
              <select id="doctor-account" required value={accountId} onChange={(event) => setAccountId(event.target.value)}>
                <option value="" disabled>Select a doctor account</option>
                {accounts.map((account) => <option key={account.user_id} value={account.user_id}>{account.name} · {account.email}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="doctor-specialisation">Specialisation</label>
              <input id="doctor-specialisation" required value={form.specialisation} onChange={(event) => setForm({ ...form, specialisation: event.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="doctor-experience">Years of experience</label>
              <input id="doctor-experience" type="number" min="0" step="1" required value={form.experience} onChange={(event) => setForm({ ...form, experience: event.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="doctor-fees">Consultation fee (₹)</label>
              <input id="doctor-fees" type="number" min="0.01" step="0.01" required value={form.fees} onChange={(event) => setForm({ ...form, fees: event.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="doctor-city">City</label>
              <input id="doctor-city" required value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
            </div>
            <div className="field full">
              <label htmlFor="doctor-hospital">Hospital or clinic</label>
              <input id="doctor-hospital" required value={form.hospital_name} onChange={(event) => setForm({ ...form, hospital_name: event.target.value })} />
            </div>
            <div className="field full">
              <label htmlFor="doctor-license">Professional license number</label>
              <input id="doctor-license" minLength="3" maxLength="128" required value={form.license_number} onChange={(event) => setForm({ ...form, license_number: event.target.value })} />
            </div>
            <div className="field full">
              <label htmlFor="doctor-bio">About the doctor</label>
              <textarea id="doctor-bio" rows={4} required value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} />
            </div>
            {error && <div className="err full" role="alert">{error}</div>}
            <div className="full">
              <button className="btn lg" disabled={busy || !accountId}>{busy ? 'Creating profile…' : 'Create pending profile'}</button>
            </div>
          </form>
        )
      )}
    </>
  );
}
