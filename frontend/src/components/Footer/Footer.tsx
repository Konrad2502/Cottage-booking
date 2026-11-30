import { Link } from "react-router";
import { MapPin, ExternalLink } from "lucide-react";

import "./Footer.scss";

const GOOGLE_MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=49.9196217%2C21.8349865";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__main">
        <div className="footer__content">
          {/* Informacje o obiekcie */}
          <div className="footer__about">
            <h2 className="footer__title">Domki Długoszówka</h2>

            <p className="footer__description">
              Odpocznij blisko natury. Komfortowe, całoroczne domki stworzone z
              myślą o wyjątkowym wypoczynku.
            </p>

            {/* Lokalizacja w Google Maps */}
            <a
              href={GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="footer__location"
              aria-label="Zobacz lokalizację Domków Długoszówka w Google Maps (otwiera nową kartę)"
            >
              <MapPin size={20} strokeWidth={1.8} aria-hidden="true" />

              <span>Zobacz naszą lokalizację</span>

              <ExternalLink size={15} strokeWidth={1.8} aria-hidden="true" />
            </a>
          </div>

          {/* Nawigacja */}
          <nav className="footer__navigation" aria-label="Nawigacja w stopce">
            <h3 className="footer__heading">Przydatne linki</h3>

            <Link to="/" className="footer__link">
              Strona główna
            </Link>

            <Link to="/my-booking" className="footer__link">
              Moja rezerwacja
            </Link>
          </nav>
        </div>

        {/* Logo */}
        <img
          src="/images/logo.png"
          alt="Logo Domki Długoszówka"
          className="footer__logo"
        />
      </div>

      {/* Dolna część stopki */}
      <div className="footer__bottom">
        <p>
          © {new Date().getFullYear()} Domki Długoszówka. Wszelkie prawa
          zastrzeżone.
        </p>
      </div>
    </footer>
  );
}
