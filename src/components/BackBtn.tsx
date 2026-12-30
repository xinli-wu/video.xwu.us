import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { IconButton } from '@mui/material';
import { useLocation, useNavigate } from 'react-router';

export default function BackBtn() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <IconButton disabled={pathname === '/'} sx={{ ml: 1 }} onClick={() => navigate(-1)} color="inherit">
      <ArrowBackIcon />
    </IconButton>
  );
}
