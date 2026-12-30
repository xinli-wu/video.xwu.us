import { useTheme } from '@mui/material';
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import LogoHubDarkH from '../assets/images/logo/logoHubDarkH.png';
import LogoHubDarkV from '../assets/images/logo/logoHubDarkV.png';
import LogoHubLightH from '../assets/images/logo/logoHubLightH.png';
import LogoHubLightV from '../assets/images/logo/logoHubLightV.png';
import LogoTubeDarkH from '../assets/images/logo/logoTubeDarkH.png';
import LogoTubeDarkV from '../assets/images/logo/logoTubeDarkV.png';
import LogoTubeLightH from '../assets/images/logo/logoTubeLightH.png';
import LogoTubeLightV from '../assets/images/logo/logoTubeLightV.png';

const logoH = {
  dark: [LogoHubDarkH, LogoTubeDarkH],
  light: [LogoHubLightH, LogoTubeLightH],
} as const;

const logoV = {
  dark: [LogoHubDarkV, LogoTubeDarkV],
  light: [LogoHubLightV, LogoTubeLightV],
} as const;

export default function Logo() {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const mode = theme.palette.mode === 'dark' ? 'dark' : 'light';
  const altLogo = 0;

  useEffect(() => {
    const favicon = document.getElementById('favicon');
    if (favicon instanceof HTMLLinkElement) {
      favicon.href = logoV[mode][altLogo];
    }
  }, [mode]);

  const onLogoClick = () => {
    if (location.pathname !== '/') {
      navigate({ pathname: '/' });
    }
  };

  return (
    <img
      src={logoH[mode][altLogo]}
      alt="Logo"
      onClick={onLogoClick}
      style={{ cursor: 'pointer', height: '100%' }}
    />
  );
}
