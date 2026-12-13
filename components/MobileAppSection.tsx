import Link from "next/link";

const userTypes = [
  {
    role: "Landlords",
    icon: "ri-home-4-line",
    features: [
      "View portfolio and rental income",
      "Track maintenance and repairs",
      "Access documents and compliance certificates",
      "Communicate with agents",
    ],
    color: "bg-[color:var(--lh-royal)]",
    iconTone: "text-[color:var(--lh-gold)]",
  },
  {
    role: "Tenants",
    icon: "ri-user-3-line",
    features: [
      "Report maintenance issues with photos",
      "Track repair progress",
      "Access tenancy documents",
      "Message your landlord or agent",
    ],
    color: "bg-[color:var(--lh-royal)]",
    iconTone: "text-[color:var(--lh-champagne)]",
  },
  {
    role: "Contractors",
    icon: "ri-hammer-line",
    features: [
      "View and manage assigned jobs",
      "Submit quotes and invoices",
      "Track work orders and schedules",
      "Get instant job notifications",
    ],
    color: "bg-[color:var(--lh-royal)]",
    iconTone: "text-[color:var(--lh-gold)]",
  },
  {
    role: "Estate Agents",
    icon: "ri-building-4-line",
    features: [
      "Full dashboard with property alerts",
      "Manage compliance and documents",
      "Approve quotes and track spending",
      "Push notifications for urgent items",
    ],
    color: "bg-[color:var(--lh-gold)]",
    iconTone: "text-[color:var(--lh-navy)]",
  },
];

export default function MobileAppSection() {
  return (
    <section className="w-full py-20 px-6 lg:px-12 bg-[color:var(--lh-deep)]">
      <div className="w-full max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-[color:var(--lh-gold)] bg-[color:var(--lh-gold-12)] px-4 py-1.5 rounded-full mb-4">
            <i className="ri-smartphone-line"></i>
            Progressive Web App
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Property management in your pocket
          </h2>
          <p className="text-[color:var(--lh-white-70)] max-w-2xl mx-auto">
            Access LetHub from any device. No app store required. Install on your home screen for instant access.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {userTypes.map((user) => (
            <div key={user.role} className="bg-[color:var(--lh-white-05)] rounded-xl border border-[color:var(--lh-white-12)] p-6">
              <div className={`w-12 h-12 ${user.color} rounded-xl flex items-center justify-center mb-4`}>
                <i className={`${user.icon} ${user.iconTone ?? "text-[color:var(--lh-gold)]"} text-xl`}></i>
              </div>
              <h3 className="text-lg font-semibold text-white mb-3">{user.role}</h3>
              <ul className="space-y-2">
                {user.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-[color:var(--lh-white-60)]">
                    <div className="w-4 h-4 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <i className="ri-check-line text-[color:var(--lh-gold)] text-sm"></i>
                    </div>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[color:var(--lh-gold)] text-[color:var(--lh-navy)] rounded-xl font-semibold text-sm hover:bg-[color:var(--lh-antique)] transition-colors whitespace-nowrap"
          >
            <i className="ri-smartphone-line text-lg"></i>
            Open LetHub
          </Link>
          <div className="flex items-center gap-4 text-sm text-[color:var(--lh-white-70)]">
            <span className="flex items-center gap-1.5">
              <i className="ri-check-line text-[color:var(--lh-gold)]"></i>
              Installable
            </span>
            <span className="flex items-center gap-1.5">
              <i className="ri-check-line text-[color:var(--lh-gold)]"></i>
              Offline Ready
            </span>
            <span className="flex items-center gap-1.5">
              <i className="ri-check-line text-[color:var(--lh-gold)]"></i>
              Push Notifications
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}