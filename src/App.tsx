/**
 * Atmosphere - La météo, en perspective
 * Application React avec Redux Toolkit & Firebase Auth + Cloud Firestore
 */

import React, { useEffect, useCallback, lazy, Suspense } from 'react';
import { useAppDispatch, useAppSelector } from './store/hooks';
import {
  fetchWeatherThunk,
  selectCityByName,
  selectCityOption,
  setCustomLocation,
} from './store/slices/weatherSlice';
import { setActiveSound } from './store/slices/soundSlice';
import { setToastMessage, setView } from './store/slices/uiSlice';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { Toast } from './components/Toast';
import { Footer } from './components/Footer';
import { ScrollNavigation } from './components/ScrollNavigation';
import { OfflineIndicator } from './components/OfflineIndicator';
import { LiveWeatherBackground } from './components/LiveWeatherBackground';
import { SplashScreen } from './components/SplashScreen';
import { RevealOnScroll } from './components/RevealOnScroll';
import { CityOption } from './utils/weatherApi';
import { assetUrl } from './utils/assetUrl';
import { audioEngine } from './utils/audioEngine';

const LiveWeatherSandbox = lazy(() =>
  import('./components/LiveWeatherSandbox').then((m) => ({ default: m.LiveWeatherSandbox }))
);
const AmbientSoundPlayer = lazy(() =>
  import('./components/AmbientSoundPlayer').then((m) => ({ default: m.AmbientSoundPlayer }))
);
const AIAssistant = lazy(() =>
  import('./components/AIAssistant').then((m) => ({ default: m.AIAssistant }))
);
const FeaturesGrid = lazy(() =>
  import('./components/FeaturesGrid').then((m) => ({ default: m.FeaturesGrid }))
);
const ReportIssueSection = lazy(() =>
  import('./components/ReportIssueSection').then((m) => ({ default: m.ReportIssueSection }))
);
const WeatherDashboard = lazy(() =>
  import('./components/WeatherDashboard').then((m) => ({ default: m.WeatherDashboard }))
);

export default function App() {
  const dispatch = useAppDispatch();

  // Redux State Selectors
  const {
    data: weather,
    selectedCityName,
    coords,
    loading: loadingWeather,
  } = useAppSelector((state) => state.weather);
  const { activeSound, volume } = useAppSelector((state) => state.sound);
  const { view, toastMessage } = useAppSelector((state) => state.ui);

  // Sync view with URL hash (#app)
  useEffect(() => {
    const handleHashChange = () => {
      if (typeof window !== 'undefined') {
        if (window.location.hash === '#app') {
          dispatch(setView('app'));
        } else if (
          !window.location.hash ||
          window.location.hash === '#' ||
          window.location.hash === ''
        ) {
          dispatch(setView('landing'));
        }
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [dispatch]);

  // Trigger weather fetch when coordinates change
  useEffect(() => {
    dispatch(fetchWeatherThunk(coords));
  }, [dispatch, coords]);

  // Toast dispatcher helper
  const showToast = useCallback(
    (msg: string) => {
      dispatch(setToastMessage(msg));
      setTimeout(() => {
        dispatch(setToastMessage(null));
      }, 3500);
    },
    [dispatch]
  );

  const handleSelectCityName = (cityName: string) => {
    dispatch(selectCityByName(cityName));
  };

  const handleSelectCityOption = (city: CityOption) => {
    dispatch(selectCityOption(city));
    showToast(`Météo chargée pour ${city.name}`);
  };

  const handleGeolocation = () => {
    if (!navigator.geolocation) {
      showToast('La géolocalisation n’est pas supportée par votre navigateur.');
      return;
    }
    showToast('Recherche de votre position GPS…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        dispatch(
          setCustomLocation({
            lat,
            lon,
            label: 'Ma position',
            country: 'Localisation GPS',
          })
        );
        showToast('Position détectée avec succès !');
      },
      () => {
        showToast('Impossible d’accéder à votre position GPS.');
      }
    );
  };

  const handleToggleSound = () => {
    if (activeSound) {
      audioEngine.stop();
      dispatch(setActiveSound(null));
      showToast('Ambiance sonore coupée');
    } else {
      audioEngine.play('rain', volume);
      dispatch(setActiveSound('rain'));
      showToast('Ambiance sonore activée : Pluie douce');
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen relative bg-transparent text-[#0c1e38] dark:text-slate-100 flex flex-col selection:bg-sky-500/30 selection:text-sky-200 transition-colors duration-300">
      {/* Page-load Splash Screen Animation */}
      <SplashScreen />

      {/* Live Dynamic Weather Background (synced with current city & theme) */}
      <LiveWeatherBackground weather={weather} />

      <div className="relative z-10 flex flex-col flex-1">
      {view === 'app' ? (
        /* Full Interactive Weather Intelligence Dashboard */
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <img
                  src={assetUrl('assets/brand/atmosphere-logo.png')}
                  alt="Atmosphere"
                  className="w-12 h-12 object-contain animate-pulse"
                />
                <span className="text-sm text-slate-500 dark:text-slate-300">
                  Chargement du tableau de bord…
                </span>
              </div>
            </div>
          }
        >
          <WeatherDashboard />
        </Suspense>
      ) : (
        /* Atmosphere Presentation Landing Page */
        <>
          {/* Floating Glassmorphic Top Navigation */}
          <Navbar
            activeSound={activeSound}
            onToggleSound={handleToggleSound}
            onNavigateToDemo={() => dispatch(setView('app'))}
            onOpenApp={() => dispatch(setView('app'))}
          />

          <main className="flex-1">
            {/* Hero Section (eagerly rendered for instant first paint) */}
            <Hero
              weather={weather}
              selectedCityName={selectedCityName}
              onSelectCity={handleSelectCityName}
              onScrollToSection={scrollToSection}
              onStartSound={handleToggleSound}
              onOpenApp={() => dispatch(setView('app'))}
            />

            {/* Below-the-fold sections code-split for smoother load */}
            <Suspense fallback={null}>
              {/* Live Weather Sandbox & Interactive Doppler Radar */}
              <RevealOnScroll>
                <LiveWeatherSandbox
                  weather={weather}
                  loading={loadingWeather}
                  selectedCityName={selectedCityName}
                  onSelectCityOption={handleSelectCityOption}
                  onRefresh={() => dispatch(fetchWeatherThunk(coords))}
                  onGeolocation={handleGeolocation}
                />
              </RevealOnScroll>

              {/* Generative Ambient Soundscape Studio */}
              <RevealOnScroll>
                <AmbientSoundPlayer
                  weather={weather}
                  activeSound={activeSound}
                  setActiveSound={(type) => {
                    dispatch(
                      setActiveSound(
                        type as 'rain' | 'wind' | 'thunder' | 'crickets' | 'birds' | null
                      )
                    );
                  }}
                  onToast={showToast}
                />
              </RevealOnScroll>

              {/* Contextual Weather AI Assistant */}
              <RevealOnScroll>
                <AIAssistant weather={weather} />
              </RevealOnScroll>

              {/* Features Bento Grid & 3-Step Walkthrough */}
              <RevealOnScroll>
                <FeaturesGrid
                  onOpenApp={() => dispatch(setView('app'))}
                  onScrollToSection={scrollToSection}
                />
              </RevealOnScroll>

              {/* Bug & Dysfunction Report Section */}
              <RevealOnScroll>
                <ReportIssueSection />
              </RevealOnScroll>
            </Suspense>
          </main>

          {/* Footer */}
          <Footer />

          {/* Floating Animated Scroll Navigation (Down arrow) */}
          <ScrollNavigation />
        </>
      )}

      {/* Toast Notification Container */}
      <Toast message={toastMessage} />

      {/* Offline Status & Local Cache Banner */}
      <OfflineIndicator onRetry={() => dispatch(fetchWeatherThunk(coords))} />
      </div>
    </div>
  );
}
