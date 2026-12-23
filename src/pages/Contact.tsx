import { useState } from 'react';
import { t } from '../lib/i18n';
import { Link } from 'react-router-dom';
import { HoursList } from '../components/Layout';
import { Field, PageHeader, SubmitButton, useForm, useSEO } from '../components/ui';
import { useSite } from '../context';
import { api } from '../lib/api';
import { IMG } from '../lib/images';
import { contactErrors } from '../lib/validation';

export default function Contact() {
  useSEO(t('Contact us'), t('Address, opening hours, phone and a message form for TASTE HEAVEN.'));
  const { info } = useSite();
  const [sent, setSent] = useState(false);
  const f = useForm({ name: '', email: '', subject: '', message: '' },
    (v) => {
      const e = contactErrors(v);
      if (v.subject.trim().length < 2) e.subject = t("Add a short subject.");
      if (v.message.trim().length < 10) e.message = t("Write at least 10 characters.");
      return e;
    },
    async (v) => { await api.sendMessage(v); setSent(true); });
  const mapPlace = 'Downtown Katameya, City Center';
  const query = encodeURIComponent(mapPlace);

  return (
    <>
      <PageHeader title={t("Contact us")} intro={t("For bookings, use the reservation page. For anything else, we are here.")} image={IMG.roomWood} />
      <section className="section wrap grid gap-16 lg:grid-cols-2">
        <div>
          <h2 className="h-card mb-4">{t("Visit or call")}</h2>
          <address className="not-italic">
            <p>{info.address}<br />{info.city}</p>
            <p className="mt-4"><a className="link" href={`tel:${info.phone.replace(/[^+\d]/g, '')}`}>{info.phone}</a><br /><a className="link break-all" href={`mailto:${info.email}`}>{info.email}</a></p>
          </address>
          <div className="mt-7 flex flex-wrap gap-3">
            <a className="btn btn-line" href="https://maps.app.goo.gl/KjdJAzx9ZvPU8GzK7" target="_blank" rel="noreferrer">{t("Get directions")}</a>
            <Link className="btn btn-gold" to="/reservations">{t("Book a table")}</Link>
          </div>
          <h2 className="h-card mb-4 mt-14">{t("Opening hours")}</h2>
          <HoursList />
        </div>
        <div>
          <h2 className="h-card mb-6">{t("Send a message")}</h2>
          {sent ? (
            <div role="status" className="border border-gold/60 p-8">
              <h3 className="h-card">{t("Message recorded")}</h3>
              <p className="muted mt-3">{t("Our team can now see it and will reply to your email.")}</p>
              <button className="btn btn-quiet mt-6" onClick={() => { f.reset(); setSent(false); }}>{t("Write another")}</button>
            </div>
          ) : (
            <form onSubmit={f.onSubmit} noValidate className="grid gap-5">
              <Field label={t("Full name")} error={f.errors.name}><input autoComplete="name" maxLength={120} {...f.bind('name')} /></Field>
              <Field label={t("Email")} error={f.errors.email}><input type="email" autoComplete="email" {...f.bind('email')} /></Field>
              <Field label={t("Subject")} error={f.errors.subject}><input maxLength={160} {...f.bind('subject')} /></Field>
              <Field label={t("Message")} error={f.errors.message}><textarea maxLength={2000} {...f.bind('message')} /></Field>
              <SubmitButton busy={f.busy} className="justify-self-start">{t("Send message")}</SubmitButton>
            </form>
          )}
        </div>
      </section>
      <iframe title={t("Map showing {place}", { place: mapPlace })} src={`https://maps.google.com/maps?q=${query}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-96 w-full border-0 grayscale invert-[.92] contrast-[.9]" />
    </>
  );
}
