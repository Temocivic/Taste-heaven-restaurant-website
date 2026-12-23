import { Armchair, CalendarDays, Clock, Gift, LayoutDashboard, Mail, MessageSquare, PartyPopper, Star, Store, Tags, Users, UtensilsCrossed } from 'lucide-react';
import { t } from '../../lib/i18n';
import { NavLink, useParams } from 'react-router-dom';
import { useSEO } from '../../components/ui';
import { CategoriesAdmin, HoursAdmin, InfoAdmin, MenuAdmin, OffersAdmin, ReviewsAdmin, TablesAdmin } from './content';
import Overview from './Overview';
import { CustomersAdmin, InboxAdmin, ReservationsAdmin, SubscribersAdmin } from './people';

const SECTIONS = {
  overview: [t("Overview"), LayoutDashboard, <Overview />], reservations: [t("Reservations"), CalendarDays, <ReservationsAdmin />],
  menu: [t("Menu items"), UtensilsCrossed, <MenuAdmin />], categories: [t("Categories"), Tags, <CategoriesAdmin />], tables: [t("Dining tables"), Armchair, <TablesAdmin />],
  customers: [t("Users"), Users, <CustomersAdmin />], offers: [t("Special offers"), Gift, <OffersAdmin />], reviews: [t("Reviews"), Star, <ReviewsAdmin />],
  events: [t("Event enquiries"), PartyPopper, <InboxAdmin key="e" table="event_inquiries" />], messages: [t("Messages"), MessageSquare, <InboxAdmin key="m" table="contact_messages" />],
  subscribers: [t("Newsletter"), Mail, <SubscribersAdmin />], hours: [t("Opening hours"), Clock, <HoursAdmin />], info: [t("Restaurant info"), Store, <InfoAdmin />],
} as const;

export default function Admin() {
  const { section = 'overview' } = useParams();
  const [title, , view] = SECTIONS[section as keyof typeof SECTIONS] ?? SECTIONS.overview;
  useSEO(t("Admin: {title}", { title }), t("Restaurant administration."), true);
  return (
    <div className="mx-auto max-w-[100rem] gap-8 px-4 pb-24 pt-24 sm:px-8 lg:grid lg:grid-cols-[14rem_1fr]">
      <nav aria-label={t("Admin")} className="-mx-4 mb-6 flex overflow-x-auto border-b border-line px-4 lg:sticky lg:top-24 lg:mx-0 lg:mb-0 lg:block lg:self-start lg:border-b-0 lg:border-r lg:px-0 lg:pr-4">
        {Object.entries(SECTIONS).map(([key, [label, Icon]]) => (
          <NavLink key={key} to={key === 'overview' ? '/admin' : `/admin/${key}`} end
            className={({ isActive }) => `flex shrink-0 items-center gap-3 whitespace-nowrap px-3 py-2.5 ${isActive ? 'bg-ash text-gold' : 'muted hover:text-ivory'}`}><Icon size={17} aria-hidden />{label}</NavLink>
        ))}
      </nav>
      <div className="min-w-0">
        <h1 className="mb-6 text-4xl">{title}</h1>
        <div key={section}>{view}</div>
      </div>
    </div>
  );
}
