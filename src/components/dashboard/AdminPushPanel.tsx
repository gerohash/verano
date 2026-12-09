import { useState, type FormEvent } from 'react'
import { Megaphone, Send, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { sendPushNotification } from '../../lib/pushNotifications'

const INPUT_CLASS =
  'w-full rounded-lg border border-line bg-[#0a0f19] px-3.5 text-[12.5px] text-white placeholder:text-muted/50 transition focus:border-warmLine focus:outline-none focus:ring-2 focus:ring-gold/20'

/** Mini-panel exclusivo del Admin para enviar un push inmediato a todo el grupo. */
export function AdminPushPanel() {
  const { isAdmin } = useAuth()
  const { showNotice } = useToast()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)

  if (!isAdmin) return null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const cleanTitle = title.trim()
    const cleanMessage = message.trim()

    if (!cleanTitle || !cleanMessage) {
      showNotice('Completá el título y el mensaje del aviso.', 'error')
      return
    }

    setSending(true)

    try {
      const result = await sendPushNotification({
        title: cleanTitle,
        body: cleanMessage,
        url: '/',
      })

      if (!result.sent) {
        showNotice(
          'El aviso se envió, pero no hay dispositivos suscritos todavía.',
          'info',
        )
      } else {
        showNotice(
          `Aviso enviado a ${result.sent} dispositivo${result.sent === 1 ? '' : 's'}.`,
          'success',
        )
      }

      setTitle('')
      setMessage('')
      setOpen(false)
    } catch (error) {
      showNotice(
        error instanceof Error
          ? error.message
          : 'No pudimos enviar el aviso.',
        'error',
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="rounded-2xl border border-gold/20 bg-[radial-gradient(circle_at_top_left,rgba(229,193,88,0.08),transparent_48%),rgba(17,22,34,0.72)] p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/25 bg-gold/[0.07] text-gold">
            <Megaphone size={16} strokeWidth={1.8} />
          </span>
          <div>
            <p className="eyebrow text-gold/80">Admin · Gero</p>
            <h2 className="mt-1 text-[15px] font-semibold text-white">
              📢 Enviar aviso a todos
            </h2>
            <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
              Manda una notificación inmediata a los celulares suscritos.
            </p>
          </div>
        </div>

        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-gold/25 bg-gold/[0.05] px-3 text-[11px] font-semibold text-gold transition hover:border-gold/45 hover:bg-gold/[0.1]"
          >
            <Send size={13} strokeWidth={2} />
            Redactar aviso
          </button>
        )}
      </div>

      {open && (
        <form onSubmit={(event) => void handleSubmit(event)} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div>
              <label htmlFor="admin-push-title" className="eyebrow mb-2 block">
                Título
              </label>
              <input
                id="admin-push-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={80}
                autoFocus
                placeholder="Ej. Actualizamos la app"
                className={`${INPUT_CLASS} h-10`}
              />
            </div>

            <div>
              <label htmlFor="admin-push-message" className="eyebrow mb-2 block">
                Mensaje
              </label>
              <textarea
                id="admin-push-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={240}
                rows={2}
                placeholder="Ej. Entrá para ver las misiones nuevas."
                className={`${INPUT_CLASS} min-h-10 resize-y py-2.5`}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={sending}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line px-3 text-[11px] font-medium text-muted transition hover:bg-white/[0.03] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={13} />
              Cancelar
            </button>
            <button
              type="submit"
              disabled={sending || !title.trim() || !message.trim()}
              className="btn-gold h-9 px-4 text-[11.5px]"
            >
              <Send size={13} strokeWidth={2} />
              {sending ? 'Enviando…' : 'Enviar'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
