import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import type { PredictionPrice } from '../services/types';
import { formatRupiah } from '../utils/formatters';

const ARAH = {
  naik: { Icon: TrendingUp, warna: 'bg-status-attention text-on-status-attention' },
  turun: { Icon: TrendingDown, warna: 'bg-primary-soft text-text' },
  stabil: { Icon: Minus, warna: 'bg-primary-soft text-text' },
};

const PENYEBAB: Record<string, string> = {
  Tinggi: 'Banyak tanaman berisiko gagal panen, sehingga pasokan berkurang.',
  Sedang: 'Sebagian tanaman berisiko gagal panen.',
  Rendah: 'Risiko gagal panen kecil, jadi harga mengikuti kondisi pasar.',
};

// Prediksi harga komoditas dalam rupiah, berdasarkan risiko gagal panen
export function PredictionPriceBox({ price, risk }: { price: PredictionPrice; risk?: string }) {
  const { Icon, warna } = ARAH[price.direction];
  const selisih =
    price.current_price === null ? null : Math.abs(price.estimated_price - price.current_price);

  let kesimpulan = 'Harga diperkirakan hampir sama';
  if (price.direction !== 'stabil') {
    kesimpulan = `Harga diperkirakan ${price.direction}`;
    if (selisih) kesimpulan += ` ${formatRupiah(selisih)} per kg`;
  }

  const alasan =
    price.direction === 'stabil'
      ? 'Tidak ada perubahan besar pada harga pasar.'
      : PENYEBAB[risk ?? ''];

  return (
    <div className="mb-4 rounded-lg border border-primary-soft bg-bg p-4">
      <p
        className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-base font-semibold ${warna}`}
      >
        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
        {kesimpulan}
      </p>
      <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-text-muted">Harga sekarang</dt>
          <dd className="text-lg font-bold text-text">
            {price.current_price !== null
              ? `${formatRupiah(price.current_price)} per kg`
              : 'Belum ada data'}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-text-muted">Perkiraan harga nanti</dt>
          <dd className="text-lg font-bold text-text">
            {formatRupiah(price.estimated_price)} per kg
          </dd>
        </div>
      </dl>
      {alasan ? <p className="mt-3 text-sm text-text">Alasan: {alasan}</p> : null}
    </div>
  );
}
