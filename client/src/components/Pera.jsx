import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from '../lib/router';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ShoeImage } from './ui';
import { CloseIcon, ArrowIcon, SparkIcon } from './Icons';
import { inr } from '../lib/format';

const SUGGESTIONS = ['Running shoes under ₹6,000', 'Any coupon codes?', 'Where is my order?', 'I wear UK 9 in Puma, what size in Air Zoom Pegasus 41?', 'Best basketball shoes', 'Do you have free shipping?'];

// Pera: floating shopping assistant chat, available on every page
export default function Pera() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([]);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open && messages.length === 0) {
      setMessages([{ role: 'pera', text: `Hi${user ? ` ${user.name.split(' ')[0]}` : ''}! I'm Pera, your Footloop shopping assistant. Ask me for shoe picks, sizing help, offers or your order status.` }]);
    }
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const send = async (text) => {
    const message = text.trim();
    if (!message || busy) return;
    const history = messages.filter((m) => m.role !== 'error').map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', text: m.text }));
    setMessages((m) => [...m, { role: 'user', text: message }]);
    setInput('');
    setBusy(true);
    try {
      const r = await api('/assistant', { method: 'POST', body: { message, history } });
      setMessages((m) => [...m, { role: 'pera', text: r.reply, products: r.products, link: r.link }]);
    } catch (e) {
      setMessages((m) => [...m, { role: 'error', text: e.message || 'Something went wrong. Please try again.' }]);
    } finally {
      setBusy(false);
    }
  };

  // Lift the button above the sticky "Add to bag" bar on phones
  const lifted = pathname.startsWith('/product/');

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className={`fixed right-4 z-40 flex items-center gap-2 rounded-full bg-ink py-3 pl-3 pr-5 text-sm font-semibold text-white shadow-pop transition hover:scale-[1.03] sm:right-6 ${lifted ? 'bottom-24 lg:bottom-6' : 'bottom-5 sm:bottom-6'}`}
          aria-label="Chat with Pera, the shopping assistant"
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-volt text-ink"><SparkIcon size={16} /></span>
          Ask Pera
        </button>
      )}

      {open && (
        <div role="dialog" aria-label="Pera shopping assistant" className="fade-in fixed inset-x-3 bottom-3 z-50 flex h-[min(620px,calc(100vh-24px))] flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-2xl sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[400px]">
          <div className="flex items-center gap-3 bg-ink px-5 py-4 text-white">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-volt text-ink"><SparkIcon size={18} /></span>
            <div className="flex-1">
              <p className="font-semibold">Pera</p>
              <p className="flex items-center gap-1.5 text-xs text-white/60"><span className="h-1.5 w-1.5 rounded-full bg-green-400" /> Footloop shopping assistant</p>
            </div>
            <button onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10" aria-label="Close chat"><CloseIcon size={18} /></button>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-paper px-4 py-4" aria-live="polite">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] ${m.role === 'user' ? '' : 'w-full'}`}>
                  <div
                    className={`whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      m.role === 'user' ? 'rounded-br-md bg-ink text-white' : m.role === 'error' ? 'border border-red-200 bg-red-50 text-red-700' : 'rounded-bl-md border border-line bg-white'
                    }`}
                  >
                    {m.text}
                  </div>
                  {m.products?.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {m.products.map((p) => (
                        <Link key={p._id} to={`/product/${p._id}`} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-2 transition hover:border-ink">
                          <ShoeImage src={p.image} alt={p.name} product={p} className="h-14 w-16 shrink-0 rounded-xl bg-mist object-cover" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{p.name}</p>
                            <p className="text-xs text-muted">{p.brand} · {inr(p.price)}</p>
                          </div>
                          <ArrowIcon size={16} className="mr-1 shrink-0" />
                        </Link>
                      ))}
                    </div>
                  )}
                  {m.link && (
                    <Link to={m.link.to} onClick={() => setOpen(false)} className="btn-ghost mt-2 px-4 py-2 text-xs">{m.link.label} <ArrowIcon size={14} /></Link>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex gap-1 px-2 py-1" aria-label="Pera is typing">
                {[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-ink/40" style={{ animationDelay: `${d * 120}ms` }} />)}
              </div>
            )}
            {messages.length <= 1 && !busy && (
              <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) => (
                  <button key={s} onClick={() => send(s)} className="rounded-full border border-line bg-white px-3 py-1.5 text-left text-xs font-medium hover:border-ink">{s}</button>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-2 border-t border-line bg-white p-3">
            <input
              ref={inputRef}
              id="pera-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about shoes, sizes, offers…"
              className="input rounded-full py-2.5 text-base sm:text-sm"
              maxLength={500}
              aria-label="Message Pera"
            />
            <button className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink text-white disabled:opacity-40" disabled={!input.trim() || busy} aria-label="Send">
              <ArrowIcon size={18} />
            </button>
          </form>
          <p className="bg-white pb-2 text-center text-[10px] text-muted">Pera can make mistakes. Check sizes and prices on the product page.</p>
        </div>
      )}
    </>
  );
}
