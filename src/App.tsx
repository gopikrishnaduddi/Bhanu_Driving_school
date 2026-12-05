import { useEffect } from 'react';
import { ExperienceProvider } from './context/ExperienceContext';
import { EnquiryProvider } from './context/EnquiryContext';
import { SoundProvider } from './context/SoundContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { Hero } from './components/sections/Hero';
import { Statistics } from './components/sections/Statistics';
import { About } from './components/sections/About';
import { Courses } from './components/sections/Courses';
import { Facilities } from './components/sections/Facilities';
import { TrainingJourney } from './components/sections/TrainingJourney';
import { Vehicles } from './components/sections/Vehicles';
import { TrainingVideos } from './components/sections/TrainingVideos';
import { RTOServices } from './components/sections/RTOServices';
import { FAQ } from './components/sections/FAQ';
import { Contact } from './components/sections/Contact';
import { EnquiryModal } from './components/forms/EnquiryModal';
import { FloatingActions } from './components/ui/FloatingActions';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { loader } from './utils/loader';
import { ScrollTrigger } from './animations/gsap';

export default function App() {
  useEffect(() => {
    loader.complete('app');
    // Images and fonts change section heights after first layout: re-measure scroll animations.
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    document.fonts?.ready.then(refresh).catch(() => undefined);
    return () => window.removeEventListener('load', refresh);
  }, []);

  return (
    <ExperienceProvider>
      <SoundProvider>
        <EnquiryProvider>
          <a
            href="#main"
            className="sr-only-focusable fixed left-4 top-4 z-[70] bg-gold px-4 py-3 font-display font-bold text-ink"
          >
            Skip to main content
          </a>
          <LoadingScreen />
          <Navbar />
          <main id="main" tabIndex={-1} className="outline-none">
            <Hero />
            <Statistics />
            <About />
            <Courses />
            <Facilities />
            <TrainingJourney />
            <Vehicles />
            <TrainingVideos />
            <RTOServices />
            <FAQ />
            <Contact />
          </main>
          <Footer />
          <FloatingActions />
          <EnquiryModal />
        </EnquiryProvider>
      </SoundProvider>
    </ExperienceProvider>
  );
}
