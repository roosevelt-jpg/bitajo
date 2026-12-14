export function IdDocSample() {
  return (
    <div className="iddoc" role="img" aria-label="Sample identity card, marked specimen">
      <svg viewBox="0 0 856 540">
        <rect width="856" height="540" fill="#e6efe0" />
        <rect width="856" height="96" fill="#0b6b3a" />
        <rect y="96" width="856" height="8" fill="#e9c46a" />
        <circle cx="70" cy="48" r="30" fill="none" stroke="#e9c46a" strokeWidth="4" />
        <path d="M58 60 l12 -26 12 26z" fill="#e9c46a" />
        <text x="120" y="44" fontFamily="Arial,Helvetica" fontWeight="800" fontSize="26" fill="#fff" letterSpacing="2">
          NATIONAL IDENTITY CARD
        </text>
        <text x="120" y="74" fontFamily="Arial,Helvetica" fontSize="17" fill="#cfe9d8" letterSpacing="1.5">
          SAMPLE DOCUMENT · FOR DESIGN ONLY
        </text>
        <rect x="40" y="128" width="230" height="290" rx="14" fill="#cdd6e4" />
        <ellipse cx="155" cy="250" rx="48" ry="58" fill="#8d5a3b" />
        <path d="M70 418 C 78 340, 232 340, 240 418 Z" fill="#2433ff" />
        <g fontFamily="Arial,Helvetica" fill="#24352a">
          <text x="300" y="150" fontSize="15" opacity=".65" letterSpacing="1">
            SURNAME
          </text>
          <text x="300" y="180" fontSize="28" fontWeight="700">
            MENSAH
          </text>
          <text x="300" y="218" fontSize="15" opacity=".65" letterSpacing="1">
            GIVEN NAMES
          </text>
          <text x="300" y="248" fontSize="28" fontWeight="700">
            AMA SERWAA
          </text>
          <text x="300" y="286" fontSize="15" opacity=".65" letterSpacing="1">
            DATE OF BIRTH
          </text>
          <text x="300" y="314" fontSize="24" fontWeight="700">
            18 APR 1996
          </text>
          <text x="520" y="286" fontSize="15" opacity=".65" letterSpacing="1">
            SEX
          </text>
          <text x="520" y="314" fontSize="24" fontWeight="700">
            F
          </text>
          <text x="300" y="352" fontSize="15" opacity=".65" letterSpacing="1">
            ID NUMBER
          </text>
          <text x="300" y="380" fontSize="24" fontWeight="700" letterSpacing="2">
            0000 0000 000
          </text>
          <text x="300" y="418" fontSize="15" opacity=".65" letterSpacing="1">
            EXPIRY
          </text>
          <text x="300" y="444" fontSize="22" fontWeight="700">
            18 APR 2031
          </text>
        </g>
        <text x="428" y="300" transform="rotate(-18 428 300)" fontFamily="Arial,Helvetica" fontWeight="900" fontSize="88" fill="#d92d46" opacity=".16" textAnchor="middle" letterSpacing="10">
          SPECIMEN
        </text>
        <rect x="0" y="476" width="856" height="64" fill="#0b6b3a" opacity=".08" />
        <text x="40" y="516" fontFamily="Courier New,monospace" fontSize="22" fill="#24352a" opacity=".75" letterSpacing="3">
          IDGHA0000000000&lt;&lt;&lt;&lt;&lt;MENSAH&lt;&lt;AMA&lt;&lt;&lt;&lt;
        </text>
      </svg>
    </div>
  );
}

export function SelfieSample() {
  return (
    <div className="selfiefig" role="img" aria-label="Selfie capture with face guide">
      <svg viewBox="0 0 260 306">
        <rect width="260" height="306" rx="24" fill="#0b0d17" />
        <ellipse cx="130" cy="150" rx="104" ry="130" fill="#e9ecf6" />
        <ellipse cx="130" cy="148" rx="46" ry="56" fill="#8d5a3b" />
        <path d="M48 280 C 58 210, 202 210, 212 280 Z" fill="#2433ff" />
        <ellipse cx="130" cy="150" rx="104" ry="130" fill="none" stroke="#d6ff3c" strokeWidth="5" strokeDasharray="560 260" strokeLinecap="round" />
      </svg>
    </div>
  );
}
