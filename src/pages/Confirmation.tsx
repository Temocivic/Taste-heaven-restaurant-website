import { Link, useParams } from 'react-router-dom';
import { t } from '../lib/i18n';
import { Mark } from '../components/Logo';
import { Details, ReservationActions } from '../components/ReservationCard';
import { ErrorState, Spinner, useAsync, useSEO } from '../components/ui';
import { useSite } from '../context';
import { api } from '../lib/api';

export default function Confirmation() {
  useSEO(t('Your reservation'), t('Reservation details.'), true);
  const { code = '' } = useParams();
  const { emailEnabled } = useSite();
  const data = useAsync(async () => {
    let saved: { code: string; email: string } | null = null;
    try { saved = JSON.parse(sessionStorage.getItem('th.booking') ?? 'null'); } catch { /* none */ }
    return saved?.code === code ? api.findReservation(code, saved.email) : null;
  }, [code]);
  const r = data.data;

  return (
    <div className="wrap max-w-2xl pb-24 pt-32">
      {data.loading && !r && <Spinner />}
      {data.error && <ErrorState message={data.error} retry={data.reload} />}
      {!data.loading && !data.error && !r && (
        <div className="text-center">
          <h1 className="h-section">{t("Look up your reservation")}</h1>
          <p className="lede mx-auto mt-5">{t("To protect your details, enter your reference and email to view it.")}</p>
          <Link to={`/reservations/manage?code=${code}`} className="btn btn-gold mt-8">{t("Find my reservation")}</Link>
        </div>
      )}
      {r && (
        <>
          <div className="text-center">
            <Mark className="mx-auto mb-6 h-14 w-14 text-gold" />
            <h1 className="h-section">{r.status === 'pending' ? t("Request received") : r.status === 'cancelled' ? t("Reservation cancelled") : t("Your table is reserved")}</h1>
            <p className="lede mx-auto mt-4">
              {r.status === 'pending' ? t("For a party of this size our team confirms by hand. Check the status here with your reference.") : r.status === 'cancelled' ? t("We hope to welcome you another evening.") : t("We look forward to welcoming you.")}
            </p>
            <p className="mt-4 text-sm text-gold-soft">{emailEnabled ? t("We are emailing the details to {email}.", { email: r.email }) : t("Keep your reference, {code}.", { code: r.code })}</p>
          </div>
          <div className="my-10"><Details r={r} /></div>
          <ReservationActions r={r} onChanged={() => data.reload()} />
          <div className="mt-8 flex flex-wrap gap-4 print:hidden">
            <button className="link" onClick={() => window.print()}>{t("Print")}</button>
            <Link to="/menu" className="link">{t("Look at the menu")}</Link>
          </div>
        </>
      )}
    </div>
  );
}
