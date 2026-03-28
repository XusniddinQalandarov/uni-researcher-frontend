import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';

export default function HomePage() {
  const t = useTranslations('Common');

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <h1 className="text-4xl font-bold mb-4">Uni-Researcher</h1>
      <p className="text-lg mb-8 text-neutral-600">AI-Powered University Matching & CRM</p>
      <div className="flex gap-4">
        <Link href="/login" className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
          {t('login')}
        </Link>
        <Link href="/register" className="px-6 py-2 bg-white text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50">
          {t('register')}
        </Link>
      </div>
    </main>
  );
}
