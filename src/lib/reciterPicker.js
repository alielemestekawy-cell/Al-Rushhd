// State transitions for the audio-library reciter search. Kept pure
// so the mobile clear/choose behaviour is directly testable: a null
// draft displays the selected reciter, while an empty-string draft
// is a genuinely cleared search box ready for a new name.
export const reciterSearchText = (draft, currentName = '') => draft ?? currentName;
export const clearReciterSearch = () => ({ draft: '', query: '', open: true });
export const chooseReciterSearch = (item) => ({
  value: item.value, draft: null, query: '', open: false,
});
