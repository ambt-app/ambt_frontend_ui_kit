/**
 * Data URI дефолтного mark Ambit — без импорта `*.svg` в бандлер.
 * Содержимое синхронизировано с `assets/logo-mark.svg`.
 */
const logoMarkSvg = `<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
  <g clip-path="url(#ambt-logo-clip)">
    <rect width="48" height="48" rx="12" fill="url(#ambt-logo-bg)"/>
    <path d="M24 7.63636L40.3636 40.3636H7.63636L24 7.63636Z" fill="white"/>
    <path d="M18.5784 25.9263L30.2724 27.3621L23.1491 37.0389L18.5784 25.9263Z" fill="url(#ambt-logo-inner)"/>
    <g filter="url(#ambt-logo-blur-stroke)">
      <path d="M17.4383 25.0467L31.5915 26.7845L22.9736 38.4681L17.4383 25.0467Z" stroke="white" stroke-opacity="0.12" stroke-width="0.96"/>
    </g>
    <g filter="url(#ambt-logo-blur-ellipse)">
      <ellipse cx="12" cy="4.79999" rx="14.4" ry="12" fill="white" fill-opacity="0.08"/>
    </g>
  </g>
  <defs>
    <filter id="ambt-logo-blur-stroke" x="14.7613" y="22.5501" width="19.6242" height="18.8082" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feFlood flood-opacity="0" result="BackgroundImageFix"/>
      <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/>
      <feGaussianBlur stdDeviation="0.96" result="effect1_foregroundBlur"/>
    </filter>
    <filter id="ambt-logo-blur-ellipse" x="-16.8" y="-21.6" width="57.6" height="52.8" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feFlood flood-opacity="0" result="BackgroundImageFix"/>
      <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/>
      <feGaussianBlur stdDeviation="7.2" result="effect1_foregroundBlur"/>
    </filter>
    <linearGradient id="ambt-logo-bg" x1="24" y1="0" x2="24" y2="48" gradientUnits="userSpaceOnUse">
      <stop stop-color="#7B6FFF"/>
      <stop offset="0.5" stop-color="#635BFF"/>
      <stop offset="1" stop-color="#4A3FD9"/>
    </linearGradient>
    <linearGradient id="ambt-logo-inner" x1="24.4254" y1="25.9263" x2="24.4254" y2="37.0389" gradientUnits="userSpaceOnUse">
      <stop stop-color="#8070FF"/>
      <stop offset="0.5" stop-color="#695FFF"/>
      <stop offset="1" stop-color="#5045E0"/>
    </linearGradient>
    <clipPath id="ambt-logo-clip">
      <rect width="48" height="48" rx="12" fill="white"/>
    </clipPath>
  </defs>
</svg>`;

export const logoMarkDataUri = `data:image/svg+xml,${encodeURIComponent(logoMarkSvg)}`;
