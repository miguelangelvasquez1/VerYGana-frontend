import RegisterForm from "@/components/auth/RegisterForm"
import RecaptchaProvider from "@/components/auth/RecaptchaProvider";
import Footer from "@/components/Footer";
import Image from "next/image";
import Link from "next/link";

export default function RegisterPage() {
  return (
    <>
      <div className="min-h-screen flex flex-col bg-gray-50 overflow-hidden">
        
        {/* Hero Section - Mobile */}
        <div className="lg:hidden bg-linear-to-r from-[#0b1440] via-[#03548C] to-[#0b1440] text-white px-4 py-6">
          <div className="text-center max-w-md mx-auto">
            <div className="mb-4">
              <h2 className="text-xl sm:text-2xl font-bold mb-2">
                Te damos la bienvenida a Ver y Gana
              </h2>
              <p className="text-sm text-blue-100 mb-4">
                ¡Descubre cómo puedes ganar recompensas!
              </p>
            </div>
            
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white/10 rounded-lg p-2">
                <span className="text-lg">💰</span>
                <span className="block text-xs mt-1">Gana dinero</span>
              </div>
              <div className="bg-white/10 rounded-lg p-2">
                <span className="text-lg">🎁</span>
                <span className="block text-xs mt-1">Sorteos diarios</span>
              </div>
              <div className="bg-white/10 rounded-lg p-2">
                <span className="text-lg">📱</span>
                <span className="block text-xs mt-1">Canjea premios</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex">
          {/* Left Panel - Desktop */}
          <div className="hidden lg:block lg:w-2/5 shrink-0 bg-linear-to-br from-[#0b1440] via-[#03548C] to-[#0b1440] text-white">
            <div className="sticky top-0 h-screen flex flex-col justify-center items-center p-6 xl:p-8 w-full">
              <div className="max-w-sm text-center">
                <Link href="/">
                  <Image src="/logos/logoDorado.png" alt="Ver y Gana" width={80} height={80} className="mx-auto mb-6" />
                </Link>
                <div className="mb-6">
                  <h2 className="text-2xl xl:text-3xl font-bold mb-3 leading-tight">
                    Te damos la bienvenida a Ver y Gana
                  </h2>
                  <p className="text-base text-blue-100 mb-6 leading-relaxed">
                    ¡Descubre cómo puedes ganar recompensas!
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-lg p-3">
                    <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-lg">💰</span>
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-sm">Gana dinero</h3>
                      <p className="text-blue-100 text-xs">Visualiza anuncios</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-lg p-3">
                    <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-lg">🎁</span>
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-sm">Sorteos diarios</h3>
                      <p className="text-blue-100 text-xs">Gana premios increíbles</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 bg-white/10 backdrop-blur-sm rounded-lg p-3">
                    <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-lg">📱</span>
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-sm">Canjea recompensas</h3>
                      <p className="text-blue-100 text-xs">Recargas y productos</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel - Form */}
          <div className="w-full lg:w-3/5 bg-white flex-1 flex flex-col">
            <div className="flex-1 flex flex-col justify-center p-6 sm:p-8 lg:p-12">
              <div className="w-full max-w-3xl mx-auto px-2 sm:px-4">
                <div className="text-center mb-4 sm:mb-6">
                </div>

                <div className="bg-white shadow-xl shadow-gray-200/50 rounded-2xl p-4 sm:p-6 lg:p-8 border border-gray-100">
                  <RecaptchaProvider>
                    <RegisterForm />
                  </RecaptchaProvider>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div>
        <Footer guest />
      </div>
    </>
  );
}