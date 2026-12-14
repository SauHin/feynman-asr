import type { Concept } from '../types/feedback'
import type { ServerMessage } from '../types/server-message'

// Satu-satunya jalur data transkrip ke UI.
// Implementasi: MockTranscriptSource (Fase 0), WebSocket (Fase 1).
export interface TranscriptSource {
  // Async karena implementasi WebSocket harus menunggu izin mic dan koneksi.
  // concepts: daftar konsep sesi ini, dipakai backend sebagai hotwords.
  start(concepts: Concept[]): Promise<void>
  stop(): void
  // Mengembalikan fungsi untuk berhenti berlangganan.
  onMessage(handler: (msg: ServerMessage) => void): () => void
  // Waktu detik 0 audio direkam (ms, performance.now()), untuk mengukur delay kata dikunci di tes laptop.
  // null sebelum audio pertama terkirim. Sumber tanpa mic tidak mengisinya.
  readonly audioStart?: number | null
}
