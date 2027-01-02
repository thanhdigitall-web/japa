import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, ChevronRight, Copy, Check, ExternalLink } from 'lucide-react';
import type { ReservationRecord } from '../types';
import { JAPA_INFO } from '../data/menuData';
import {
  createReservationApi,
  fetchReservationSlotsApi,
  type TimeSlotAvailability,
} from '../services/api';

interface HomeReservationSectionProps {
  onConfirmReservation?: (reservation: ReservationRecord) => void;
}

const GUEST_OPTIONS = [1, 2, 3, 4, 5, 6, 8, 10];

const DEFAULT_SLOTS: TimeSlotAvailability[] = [
  { time: '11:00', status: 'available' },
  { time: '11:30', status: 'available' },
  { time: '12:00', status: 'available' },
  { time: '12:30', status: 'available' },
  { time: '13:00', status: 'available' },
  { time: '17:30', status: 'available' },
  { time: '18:00', status: 'available' },
  { time: '18:30', status: 'available' },
  { time: '19:00', status: 'available' },
  { time: '19:30', status: 'available' },
  { time: '20:00', status: 'available' },
  { time: '20:30', status: 'available' },
];

const EXPERIENCE_OPTIONS: { id: ReservationRecord['experience']; label: string }[] = [
  { id: 'alacarte', label: 'Gọi món À la carte' },
  { id: 'bbq-party', label: 'Lẩu Nướng BBQ / Tiệc nhóm' },
  { id: 'japa-night', label: 'Đêm nghệ thuật JAPA Night' },
];

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const INPUT_CLASS =
  'w-full bg-[#150F0C] border border-white/15 focus:border-[#D49B27] rounded px-3 py-2.5 text-xs sm:text-sm text-[#F5F2EB] placeholder:text-[#7E7163] focus:outline-none transition-colors';

export const HomeReservationSection: React.FC<HomeReservationSectionProps> = ({
  onConfirmReservation,
}) => {
  const [guests, setGuests] = useState(4);
  const [date, setDate] = useState(getTodayISO);
  const [time, setTime] = useState('19:00');
  const [seating] = useState<ReservationRecord['seating']>('main-hall');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');

  // Optional collapsible details
  const [showExtras, setShowExtras] = useState(false);
  const [email, setEmail] = useState('');
  const [experience, setExperience] = useState<ReservationRecord['experience']>('alacarte');
  const [occasion, setOccasion] = useState('Dùng bữa cùng gia đình / bạn bè');
  const [specialRequest, setSpecialRequest] = useState('');

  const [slots, setSlots] = useState<TimeSlotAvailability[]>(DEFAULT_SLOTS);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmed, setConfirmed] = useState<ReservationRecord | null>(null);
  const [zaloCopied, setZaloCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetchReservationSlotsApi(date)
      .then((res) => {
        if (!active) return;
        const combined = [...res.lunch, ...res.dinner];
        if (combined.length > 0) {
          setSlots(combined);
          const currentSlot = combined.find((s) => s.time === time);
          if (currentSlot?.status === 'full') {
            const firstOpen = combined.find((s) => s.status !== 'full');
            if (firstOpen) setTime(firstOpen.time);
          }
        }
      })
      .catch(() => {
        if (active) setSlots(DEFAULT_SLOTS);
      });
    return () => {
      active = false;
    };
  }, [date]);

  const buildZaloMessage = (res: ReservationRecord) => {
    const lines = [
      `[JAPA ĐÀ NẴNG] Xác nhận đặt bàn #${res.id}`,
      `- Khách hàng: ${res.customerName} (${res.phone})`,
      `- Thời gian: ${res.time} ngày ${res.date}`,
      `- Số khách: ${res.guests} khách`,
    ];
    if (res.specialRequest) {
      lines.push(`- Ghi chú: ${res.specialRequest}`);
    }
    return lines.join('\n');
  };

  const fallbackCopy = (text: string): boolean => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const copyTextToClipboard = (text: string) => {
    // Copy synchronously first while current tab definitely has focus
    const ok = fallbackCopy(text);
    if (!ok && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {});
    } else if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {});
    }
  };

  const copyZaloMessage = (res: ReservationRecord) => {
    copyTextToClipboard(buildZaloMessage(res));
    setZaloCopied(true);
    window.setTimeout(() => setZaloCopied(false), 5000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim() || submitting) return;
    setErrorMsg('');
    setSubmitting(true);

    // Pre-copy draft synchronously & open tab inside user gesture so popup/clipboard aren't blocked
    const draftSummary = [
      `[JAPA ĐÀ NẴNG] Đặt bàn`,
      `- Khách hàng: ${customerName.trim()} (${phone.trim()})`,
      `- Thời gian: ${time} ngày ${date}`,
      `- Số khách: ${guests} khách`,
      ...(specialRequest.trim() ? [`- Ghi chú: ${specialRequest.trim()}`] : []),
    ].join('\n');
    copyTextToClipboard(draftSummary);
    const zaloWin = window.open('about:blank', '_blank');

    try {
      const created = await createReservationApi({
        guests,
        date,
        time,
        seating,
        experience,
        customerName: customerName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        occasion,
        specialRequest: specialRequest.trim(),
      });
      setConfirmed(created);
      onConfirmReservation?.(created);

      // Update clipboard with exact #RES-xxxx code and redirect opened tab to Zalo
      copyZaloMessage(created);
      if (zaloWin && !zaloWin.closed) {
        zaloWin.location.href = JAPA_INFO.zaloUrl;
      } else {
        window.open(JAPA_INFO.zaloUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      if (zaloWin && !zaloWin.closed) {
        zaloWin.close();
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể gửi yêu cầu đặt bàn lúc này. Vui lòng thử lại hoặc gọi Hotline.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setConfirmed(null);
    setCustomerName('');
    setPhone('');
    setEmail('');
    setSpecialRequest('');
    setErrorMsg('');
    setZaloCopied(false);
  };

  return (
    <section id="dat-ban" className="relative bg-[#0B0706] border-t border-[#D49B27]/15">
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:min-h-[540px]">
        {/* Left: Keep full image width by expanding column to 6 cols while offsetting from left edge */}
        <div className="lg:col-span-6 lg:pl-16 xl:pl-28 2xl:pl-36">
          <div className="relative min-h-[260px] sm:min-h-[340px] lg:h-full overflow-hidden bg-[#0A0605]">
            <img
              src="/assets/moments/moment-7.jpg"
              alt="Không gian nhà hàng JAPA 187 Đường 30/4, Đà Nẵng"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover object-[72%_center] brightness-[0.88] contrast-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/15" />

            <div className="relative h-full flex flex-col justify-end p-6 sm:p-8 lg:p-10 space-y-1.5">
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl text-[#FFFFFF] font-medium tracking-tight drop-shadow">
                Đặt bàn tại JAPA
              </h2>
              <p className="text-xs sm:text-sm text-[#E5DDD2] drop-shadow">
                187 Đường 30/4, Đà Nẵng
              </p>
              <p className="text-xs sm:text-sm text-[#E5DDD2] drop-shadow">
                Gọi nhanh{' '}
                <a
                  href={JAPA_INFO.phoneHref}
                  className="text-[#F7D774] hover:underline font-medium whitespace-nowrap"
                >
                  {JAPA_INFO.phone}
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Right: Clean minimalist reservation form */}
        <div className="lg:col-span-6 flex items-center justify-center px-5 py-10 sm:px-10 sm:py-14 lg:px-10 xl:px-14">
          {confirmed ? (
            <div className="w-full max-w-xl bg-[#120C09] border border-emerald-500/40 rounded-lg p-6 sm:p-8 text-center space-y-5">
              <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="font-mono text-xs text-[#F7D774] uppercase tracking-widest">
                  Mã đặt bàn: #{confirmed.id}
                </p>
                <h3 className="font-display text-2xl text-[#FFFFFF]">Đặt Bàn Thành Công!</h3>
                <p className="text-xs text-[#B8AA99]">
                  JAPA đã tiếp nhận thông tin và sẽ xác nhận với quý khách trong ít phút.
                </p>
              </div>

              <div className="bg-[#0A0605] border border-white/10 rounded p-4 text-xs text-left space-y-2 text-[#D8CFC2]">
                <div className="flex justify-between gap-3">
                  <span className="text-[#9C8F7E]">Khách hàng:</span>
                  <span className="text-white font-medium text-right">
                    {confirmed.customerName} ({confirmed.phone})
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#9C8F7E]">Thời gian:</span>
                  <span className="text-[#FDE68A] font-medium">
                    {confirmed.time} &bull; {confirmed.date}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[#9C8F7E]">Số khách:</span>
                  <span className="text-white font-medium">{confirmed.guests} khách</span>
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-2.5">
                <a
                  href={JAPA_INFO.zaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => copyZaloMessage(confirmed)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded bg-[#D49B27] hover:bg-[#E5B84B] text-[#0A0605] text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>Nhắn Zalo (tự chép nội dung)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => copyZaloMessage(confirmed)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded border border-white/15 hover:border-[#F7D774] text-[#E2D8C9] hover:text-[#F7D774] text-xs font-medium cursor-pointer transition-colors"
                >
                  {zaloCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Đã chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Chép nội dung</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2.5 rounded bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Đặt bàn khác
                </button>
              </div>

              {zaloCopied && (
                <p className="text-[11px] text-emerald-300">
                  ✓ Đã chép sẵn thông tin đặt bàn — quý khách chỉ cần dán (Ctrl+V / Dán) vào khung
                  chat Zalo để gửi!
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="w-full max-w-xl space-y-4">
              {/* Row 1: Số khách | Ngày | Giờ */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                <div className="space-y-1.5">
                  <label className="block text-[11px] sm:text-xs text-[#B8AA99]">Số khách</label>
                  <select
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className={INPUT_CLASS}
                  >
                    {GUEST_OPTIONS.map((num) => (
                      <option key={num} value={num}>
                        {num} khách
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] sm:text-xs text-[#B8AA99]">Ngày</label>
                  <input
                    type="date"
                    required
                    min={getTodayISO()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={`${INPUT_CLASS} [color-scheme:dark]`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] sm:text-xs text-[#B8AA99]">Giờ</label>
                  <select
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    {slots.map((slot) => (
                      <option
                        key={slot.time}
                        value={slot.time}
                        disabled={slot.status === 'full'}
                      >
                        {slot.time}
                        {slot.status === 'full' ? ' (Hết chỗ)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 2: Họ và tên | Số điện thoại */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="block text-[11px] sm:text-xs text-[#B8AA99]">
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className={INPUT_CLASS}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] sm:text-xs text-[#B8AA99]">
                    Số điện thoại *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0905 xxx xxx"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              {/* Row 4: Collapsible Extra Request Toggle */}
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => setShowExtras((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs text-[#E5C267] hover:text-[#FDE68A] transition-colors cursor-pointer"
                >
                  <ChevronRight
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${showExtras ? 'rotate-90' : ''
                      }`}
                  />
                  <span>Thêm yêu cầu (email, dịp đặc biệt, ghi chú)</span>
                </button>

                {showExtras && (
                  <div className="mt-3 space-y-3 pt-3 border-t border-white/10">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="block text-[11px] text-[#B8AA99]">
                          Email (không bắt buộc)
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="email@domain.com"
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-[11px] text-[#B8AA99]">Trải nghiệm</label>
                        <select
                          value={experience}
                          onChange={(e) =>
                            setExperience(e.target.value as ReservationRecord['experience'])
                          }
                          className={INPUT_CLASS}
                        >
                          {EXPERIENCE_OPTIONS.map((exp) => (
                            <option key={exp.id} value={exp.id}>
                              {exp.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[11px] text-[#B8AA99]">Dịp đặc biệt</label>
                      <select
                        value={occasion}
                        onChange={(e) => setOccasion(e.target.value)}
                        className={INPUT_CLASS}
                      >
                        <option>Dùng bữa cùng gia đình / bạn bè</option>
                        <option>Sinh nhật / Kỷ niệm</option>
                        <option>Tiếp khách / Đối tác</option>
                        <option>Hẹn hò lãng mạn</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[11px] text-[#B8AA99]">Ghi chú thêm</label>
                      <textarea
                        rows={2}
                        value={specialRequest}
                        onChange={(e) => setSpecialRequest(e.target.value)}
                        placeholder="Ghế em bé, trang trí bàn sinh nhật, yêu cầu riêng..."
                        className={`${INPUT_CLASS} resize-none`}
                      />
                    </div>
                  </div>
                )}
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded bg-red-950/50 border border-red-500/40 text-xs text-red-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Row 5: Submit button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                {submitting ? 'Đang xác nhận...' : 'Xác nhận đặt bàn'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
