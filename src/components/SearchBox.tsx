import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';
import {
  Box,
  ClickAwayListener,
  Collapse,
  Divider,
  IconButton,
  InputBase,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  useTheme,
} from '@mui/material';
import dayjs from 'dayjs';
import { type ChangeEvent, type FocusEvent, type FormEvent, type MouseEvent, useEffect, useRef, useState } from 'react';
import { createSearchParams, useNavigate, useSearchParams } from 'react-router';
import Siriwave from 'react-siriwave';
import { TransitionGroup } from 'react-transition-group';
import VoiceInput from './VoiceInput';

interface Suggestion {
  q: string;
  t: number;
}

const readHistory = (): Suggestion[] => {
  try {
    return JSON.parse(localStorage.qHistory || '[]') as Suggestion[];
  } catch {
    return [];
  }
};

export default function SearchBox() {
  const navigate = useNavigate();
  const theme = useTheme();
  const [searchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>(readHistory);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [voiceInput, setVoiceInput] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  });

  useEffect(() => {
    localStorage.qHistory = JSON.stringify(suggestions);
  }, [suggestions]);

  const updateSuggestions = (query: string) => {
    setSuggestions((prev) => [...prev.filter((x) => x.q !== query), { q: query, t: dayjs().unix() }]);
    navigate({ pathname: '/search', search: `?${createSearchParams({ q: query })}` }, { state: { q: query } });
  };

  const onQSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    updateSuggestions(q);
    setSuggestOpen(false);
  };

  const onInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.preventDefault();
    setQ(e.target.value);
  };

  const onSuggestionClick = (e: MouseEvent<HTMLElement>, suggestionQ: string) => {
    e.preventDefault();
    if (e.type === 'mousedown') {
      setQ(suggestionQ);
      updateSuggestions(suggestionQ);
      navigate({ pathname: '/search', search: `?${createSearchParams({ q: suggestionQ })}` });
    }
    setSuggestOpen(false);
  };

  const onSearchBoxBlur = (e: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.preventDefault();
    setSuggestOpen(false);
  };

  const onSuggestionDeleteClick = (e: MouseEvent<HTMLElement>, suggestionQ: string) => {
    e.preventDefault();
    e.stopPropagation();
    setSuggestions((prev) => prev.filter((x) => x.q !== suggestionQ));
  };

  const onSiriwaveClickAway = () => {
    if (voiceInput) setVoiceInput(false);
  };

  return (
    <ClickAwayListener onClickAway={onSiriwaveClickAway}>
      <Paper component="form" sx={{ m: 2 }} onSubmit={onQSubmit}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <IconButton type="submit" sx={{ p: '10px' }} aria-label="search" disabled={q.length === 0}>
            <SearchIcon />
          </IconButton>
          <InputBase
            inputRef={inputRef}
            sx={{ ml: 1 }}
            disabled={voiceInput}
            fullWidth
            placeholder="Search YouTube Videos"
            slotProps={{
              input: {
                'aria-label': 'search youtube videos',
                style: {
                  fontStyle: voiceInput ? 'italic' : 'normal',
                  color: voiceInput ? theme.palette.grey[400] : theme.palette.text.primary,
                },
              },
            }}
            value={voiceInput ? interimTranscript : q}
            onChange={onInputChange}
            onBlur={onSearchBoxBlur}
            onClick={() => (voiceInput ? undefined : setSuggestOpen(true))}
          />
          <VoiceInput
            setQ={setQ}
            setInterimTranscript={setInterimTranscript}
            voiceInput={voiceInput}
            setVoiceInput={setVoiceInput}
          />
        </Box>
        <Collapse in={voiceInput}>
          <Divider />
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div style={{ maxWidth: 500 }}>
              <Siriwave
                height={200}
                color={theme.palette.primary.main}
                cover
                speed={0.075}
                ratio={1}
                amplitude={0.5}
              />
            </div>
          </div>
        </Collapse>
        {suggestions.length > 0 && (
          <Collapse in={suggestOpen} timeout={150}>
            <Stack sx={{ m: 0.25, textAlign: 'start' }}>
              <Divider />
              <List>
                <TransitionGroup>
                  {[...suggestions].sort((a, b) => b.t - a.t).map(({ q: suggestionQ }) => (
                    <Collapse key={suggestionQ}>
                      <Stack direction="row">
                        <ListItemButton dense onMouseDown={(e) => onSuggestionClick(e, suggestionQ)}>
                          <ListItemText>{suggestionQ}</ListItemText>
                        </ListItemButton>
                        <IconButton
                          aria-label="delete"
                          size="small"
                          onMouseDown={(e) => onSuggestionDeleteClick(e, suggestionQ)}
                        >
                          <ClearIcon />
                        </IconButton>
                      </Stack>
                    </Collapse>
                  ))}
                </TransitionGroup>
              </List>
            </Stack>
          </Collapse>
        )}
      </Paper>
    </ClickAwayListener>
  );
}
