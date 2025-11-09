import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "~/components/Header";
import { useLanguageStore } from "~/stores/languageStore";
import { t } from "~/utils/translations";
import {
  MessageSquare,
  Map,
  Bell,
  Gamepad2,
  ArrowRight,
  CheckCircle,
} from "lucide-react";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const language = useLanguageStore((state) => state.language);

  const features = [
    {
      icon: MessageSquare,
      title: t("home.features.feedback.title", language),
      description: language === "ru" 
        ? "Сообщайте о проблемах, голосуйте за важные обращения и получайте помощь AI-ассистента"
        : "Мәселелер туралы хабарлаңыз, маңызды өтініштерге дауыс беріңіз және AI-көмекшіден көмек алыңыз",
      link: "/feedback",
      gradient: "from-blue-500 to-cyan-500",
      image: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&q=80",
    },
    {
      icon: Map,
      title: t("home.features.map.title", language),
      description: t("home.features.map.description", language),
      link: "/map",
      gradient: "from-green-500 to-emerald-500",
      image: "https://images.unsplash.com/photo-1524661135-423995f22d0b?w=800&q=80",
    },
    {
      icon: Bell,
      title: t("home.features.alerts.title", language),
      description: t("home.features.alerts.description", language),
      link: "/alerts",
      gradient: "from-orange-500 to-red-500",
      image: "https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80",
    },
    {
      icon: Gamepad2,
      title: t("home.features.game.title", language),
      description: language === "ru"
        ? "Учитесь заботиться об окружающей среде с AI-викторинами и соревнуйтесь в таблице лидеров"
        : "AI-викториналармен қоршаған ортаны қорғауды үйреніңіз және көшбасшылар кестесінде жарысыңыз",
      link: "/game",
      gradient: "from-purple-500 to-pink-500",
      image: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=800&q=80",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <Header />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 py-20 sm:py-32">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?w=1600&q=80')] bg-cover bg-center opacity-10" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
              {t("home.title", language)}
            </h1>
            <p className="mt-6 text-xl leading-8 text-blue-100">
              {t("home.subtitle", language)}
            </p>
            <p className="mt-4 text-lg text-blue-200">
              {t("home.description", language)}
            </p>
            <div className="mt-10 flex items-center justify-center gap-6">
              <Link
                to="/feedback"
                className="group flex items-center gap-2 rounded-full bg-white px-8 py-4 text-base font-semibold text-blue-700 shadow-lg transition-all hover:scale-105 hover:shadow-xl"
              >
                {t("home.cta", language)}
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                to="/game"
                className="group flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 px-8 py-4 text-base font-semibold text-white shadow-lg transition-all hover:scale-105 hover:from-purple-700 hover:to-pink-700 hover:shadow-xl"
              >
                <Gamepad2 className="h-5 w-5" />
                {language === "ru" ? "Сыграть EcoReflect!" : "EcoReflect ойнау!"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              {t("home.features.title", language)}
            </h2>
          </div>
          
          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => (
              <Link
                key={index}
                to={feature.link}
                className="group relative overflow-hidden rounded-2xl bg-white shadow-lg transition-all hover:scale-105 hover:shadow-2xl"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={feature.image}
                    alt={feature.title}
                    className="h-full w-full object-cover transition-transform group-hover:scale-110"
                  />
                  <div className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-60`} />
                </div>
                <div className="p-6">
                  <div className={`mb-4 inline-flex rounded-lg bg-gradient-to-br ${feature.gradient} p-3 text-white shadow-lg`}>
                    <feature.icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm text-gray-600">
                    {feature.description}
                  </p>
                  <div className="mt-4 flex items-center text-sm font-medium text-blue-600">
                    {t("common.view", language)}
                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-gray-900">
                {language === "ru"
                  ? "Почему AqtauLink?"
                  : "Неліктен AqtauLink?"}
              </h2>
              <div className="mt-8 space-y-6">
                {[
                  {
                    ru: "Голосуйте за важные обращения и влияйте на решение проблем",
                    kk: "Маңызды өтініштерге дауыс беріңіз және мәселелерді шешуге әсер етіңіз",
                  },
                  {
                    ru: "AI-помощник поможет составить эффективное обращение",
                    kk: "AI-көмекші тиімді өтініш жасауға көмектеседі",
                  },
                  {
                    ru: "Прозрачность в решении городских проблем",
                    kk: "Қалалық мәселелерді шешудегі ашықтық",
                  },
                  {
                    ru: "Образовательные игры с AI-генерацией вопросов и таблицей лидеров",
                    kk: "AI-сұрақтар генерациясы және көшбасшылар кестесі бар білім беру ойындары",
                  },
                  {
                    ru: "Актуальная информация о событиях города",
                    kk: "Қалалық оқиғалар туралы өзекті ақпарат",
                  },
                ].map((benefit, index) => (
                  <div key={index} className="flex gap-4">
                    <div className="flex-shrink-0">
                      <CheckCircle className="h-6 w-6 text-green-500" />
                    </div>
                    <p className="text-lg text-gray-700">
                      {benefit[language]}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative">
              <img
                src="https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=800&q=80"
                alt="Aktau city"
                className="rounded-2xl shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
