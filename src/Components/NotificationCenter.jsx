import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { api, message } from '../quizApi';

const bytes = base64 => Uint8Array.from(atob(base64.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(base64.length / 4) * 4, '=')), char => char.charCodeAt(0));
export async function disconnectPush(role) {
  try {
    const registration = await navigator.serviceWorker?.getRegistration('/quiz-sw.js');
    const subscription = await registration?.pushManager.getSubscription();
    if (!subscription) return;
    await api.delete(`/${role}/notifications/subscriptions`, { data: { endpoint: subscription.endpoint } }).catch(() => {});
    await subscription.unsubscribe();
  } catch {}
}
export default function NotificationCenter({ role }) {
  const token = role === 'admin' ? localStorage.getItem('adminToken') : sessionStorage.getItem('studentToken');
  const root = `/${role}/notifications`;
  const [items, setItems] = useState([]), [unread, setUnread] = useState(0), [open, setOpen] = useState(false), [config, setConfig] = useState(null), [email, setEmail] = useState(''), [enabled, setEnabled] = useState(true), [pushEnabled, setPushEnabled] = useState(false), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    if (!token) return;
    try { const r = await api.get(root); setItems(r.data.notifications); setUnread(r.data.unread); } catch {}
  }, [root, token]);
  useEffect(() => { load(); const timer = setInterval(load, 60000); return () => clearInterval(timer); }, [load]);
  useEffect(() => {
    if (!open) return;
    api.get(`${root}/config`).then(r => { setConfig(r.data); setEmail(r.data.email); setEnabled(r.data.emailNotifications); }).catch(e => setError(message(e)));
    if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistration('/quiz-sw.js').then(async registration => {
      const subscription = await registration?.pushManager.getSubscription();
      if (!subscription) return setPushEnabled(false);
      const response = await api.get(`${root}/subscriptions`, { params: { endpoint: subscription.endpoint } });
      setPushEnabled(response.data.subscribed);
    }).catch(() => {});
  }, [open, root]);
  const saveSettings = async () => { setBusy(true); setError(''); try { await api.put(`${root}/settings`, { email, emailNotifications: enabled }); setConfig(c => ({ ...c, email, emailNotifications: enabled })); } catch (e) { setError(message(e)); } finally { setBusy(false); } };
  const togglePush = async () => {
    setBusy(true); setError('');
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window) || !window.isSecureContext) throw Error('Browser push requires a supported browser and HTTPS or localhost.');
      if (!pushEnabled && await Notification.requestPermission() !== 'granted') throw Error('Browser permission was not granted.');
      const registration = await navigator.serviceWorker.register('/quiz-sw.js');
      let subscription = await registration.pushManager.getSubscription();
      if (subscription && pushEnabled) { await api.delete(`${root}/subscriptions`, { data: { endpoint: subscription.endpoint } }); await subscription.unsubscribe(); setPushEnabled(false); }
      else {
        if (!config?.vapidPublicKey) throw Error('Push notifications are not configured on the server.');
        if (!subscription) subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(config.vapidPublicKey) });
        await api.post(`${root}/subscriptions`, subscription.toJSON());
        setPushEnabled(true);
      }
    } catch (e) { setError(message(e)); } finally { setBusy(false); }
  };
  if (!token) return null;
  return <div className="notification-center"><button type="button" className="text-button notification-toggle" onClick={() => { setOpen(!open); load(); }} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open}><Bell size={18} />{unread > 0 && <span className="notification-count">{unread}</span>}</button>{open && <div className="notification-popover"><div className="section-topline"><h2>Notifications</h2><button className="button button-plain" onClick={async () => { await api.post(`${root}/read-all`); load(); }}>Mark all read</button></div>{error && <p className="notice error" role="alert">{error}</p>}<div className="notification-list">{items.length ? items.map(item => <Link key={item._id} className={`notification-item ${item.readAt ? '' : 'unread'}`} to={item.url} onClick={() => { api.patch(`${root}/${item._id}/read`).then(load).catch(() => {}); setOpen(false); }}><strong>{item.title}</strong><span>{item.body}</span><small>{new Date(item.visibleAt).toLocaleString()}</small></Link>) : <p>No notifications yet.</p>}</div><details className="notification-settings"><summary>Delivery settings</summary><label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} /></label><label><input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} /> Email notifications</label><p className="field-help">{config?.emailEnabled === false ? 'Email delivery is disabled by the server.' : config?.emailConfigured ? 'Email delivery is configured.' : 'Email delivery requires Resend settings on the server.'}</p><button className="button button-secondary" disabled={busy} onClick={saveSettings}>Save email settings</button><button className="button button-secondary" disabled={busy || (!pushEnabled && !config?.pushConfigured)} onClick={togglePush}>{pushEnabled ? 'Disable browser push' : 'Enable browser push'}</button><p className="field-help">Browser push requires permission and HTTPS or localhost.</p></details></div>}</div>;
}
