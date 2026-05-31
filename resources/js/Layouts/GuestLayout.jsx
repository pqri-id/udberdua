import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link } from '@inertiajs/react';

export default function GuestLayout({ children }) {
    return (
        <div className="flex min-h-screen flex-col items-center gradient-bg-page py-6 px-4 sm:justify-center sm:py-0">
            <div className="mb-6">
                <Link href="/">
                    <ApplicationLogo className="h-16 w-16 md:h-20 md:w-20 fill-current text-indigo-500" />
                </Link>
            </div>

            {/* Ubah max-w-5xl menjadi max-w-full atau sesuaikan dengan lebar max box login lo.
                Gunakan w-full agar di HP dia bisa selebar layar (dikurangi padding px-4 di atas).
            */}
            <div className="w-full flex justify-center">
                {children}
            </div>
        </div>
    );
}