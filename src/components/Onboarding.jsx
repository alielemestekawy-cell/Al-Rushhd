// Optional first-run setup (UI/UX P0-4), lazy: three skippable
// steps — language, place, notifications — each explaining why a
// permission is asked before it is asked. No account anywhere;
// every choice writes the same local settings used later, and
// skipping the whole setup is always one tap away. Moved out of
// App.jsx (2026-12-30) so returning visits do not parse it.
import React from 'react';
import './Onboarding.css';
import * as onboardingLib from '../lib/onboarding.js';
import * as locationLib from '../lib/location.js';

export default function Onboarding({ ctx }) {
  const {
    tr, lang, fmtNum, step, advance, finishOnboarding, back, headingRef,
    LANGUAGES, chooseLanguage, cityDisplay, useGps, placeQuery, setPlaceQuery,
    doPlaceSearch, placeState, placeResults, applyLocation, cityName,
    currentCity, CITIES, cityLabel, chooseCity, gpsError, nativeNotif,
    notifPerm, notifSettings, setPrayerMaster, toggleNotif,
    applyNativeNotifState, nativeCall, Icon, SearchBox, LoadingState, Empty,
  } = ctx;
  return (
      <div className="app onboarding">
        <header className="topbar">
          <h1>{tr('appName')}</h1>
          <p className="motto">﴿وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا﴾</p>
          <p className="tagline">{tr('tagline')}</p>
        </header>
        <section className="card onboarding-card" aria-label={tr('onboardingTitle')}
          onKeyDown={(e) => { if (e.key === 'Escape') finishOnboarding(); }}>
          <div className="row spread onboarding-top">
            <p className="onboarding-stepof" aria-live="polite">
              {tr('onboardingStepOf')
                .replace('{step}', fmtNum(lang, step + 1))
                .replace('{total}', fmtNum(lang, onboardingLib.ONBOARDING_STEP_COUNT))}
            </p>
            <button className="onboarding-skipsetup" onClick={finishOnboarding}>{tr('onboardingSkipSetup')}</button>
          </div>
          <div className="onboarding-dots" aria-hidden="true">
            {onboardingLib.ONBOARDING_STEPS.map((name, i) => (
              <span key={name} className={i === step ? 'dot active' : 'dot'} />
            ))}
          </div>
          <h2 ref={headingRef} tabIndex={-1} className="onboarding-heading">
            {step === 0 ? tr('onboardingTitle') : step === 1 ? tr('locationSection') : tr('notifications')}
          </h2>
          {step === 0 && (<>
            <p className="onboarding-text">{tr('onboardingIntro')}</p>
            <p className="onboarding-text">{tr('onboardingLanguageWhy')}</p>
            <div className="langmenu onboarding-languages" role="group" aria-label={tr('language')}>
              {LANGUAGES.map((l) => (
                <button key={l.code} lang={l.code} dir={l.dir}
                  className={l.code === lang ? 'active' : ''}
                  aria-pressed={l.code === lang}
                  onClick={() => chooseLanguage(l.code)}>
                  {l.native}{l.code === lang ? ' ✓' : ''}
                </button>
              ))}
            </div>
          </>)}
          {step === 1 && (<>
            <p className="onboarding-text">{tr('onboardingLocationWhy')}</p>
            <p className="onboarding-chosen">
              {tr('onboardingLocationChosen').replace('{place}', cityDisplay)}
            </p>
            <button className="primary" onClick={useGps}><Icon name="pin" size={18} /> {tr('useMyLocation')}</button>
            <h3>{tr('searchCity')}</h3>
            <div className="row">
              <SearchBox value={placeQuery} onChange={setPlaceQuery} placeholder={tr('citySearchPlaceholder')} />
              <button className="primary" onClick={doPlaceSearch}>{tr('search')}</button>
            </div>
            {placeState === 'loading' && <LoadingState text={tr('loading')} />}
            {placeState === 'error' && <p className="notice" role="alert">{tr('error')}</p>}
            {placeState === 'empty' && <Empty text={tr('noPlaceResults')} hint={tr('emptySearchHint')} />}
            {placeResults.map((r, i) => (
              <button key={i} className="listitem" onClick={() => applyLocation(r.name, r.lat, r.lng, r.tz || locationLib.deviceTimeZone(), r.countryCode)}>
                <Icon name="pin" size={16} /> {r.name}
              </button>
            ))}
            <p className="notice">{tr('placeSearchNote')}</p>
            <label className="row spread">{tr('changeCity')}
              <select value={cityName} onChange={(e) => chooseCity(e.target.value)} aria-label={tr('changeCity')}>
                {!currentCity && <option value={cityName}>{cityName}</option>}
                {CITIES.map((c) => <option key={c.name} value={c.name}>{cityLabel(c, lang)}</option>)}
              </select>
            </label>
            {gpsError && <p className="notice" role="alert">{gpsError}</p>}
          </>)}
          {step === 2 && (<>
            <p className="onboarding-text">{tr('onboardingNotificationsWhy')}</p>
            {!nativeNotif && notifPerm === 'unsupported' && <p className="notice" role="alert">{tr('notifUnsupported')}</p>}
            {notifPerm === 'denied' && <p className="notice" role="alert">{tr(nativeNotif ? 'nativePermissionDenied' : 'permissionDenied')}</p>}
            {notifPerm === 'granted' && <p className="notice">{tr('permissionGranted')}</p>}
            <label className="row"><input type="checkbox" checked={!!notifSettings.prayer} onChange={(e) => setPrayerMaster(e.target.checked)} /> {tr('notifPrayer')}</label>
            <label className="row"><input type="checkbox" checked={!!notifSettings.adhkar} onChange={(e) => toggleNotif('adhkar', e.target.checked)} /> {tr('notifAdhkar')}</label>
            {nativeNotif && notifPerm === 'granted' && nativeNotif.exactAlarm !== 'granted' && (
              <>
                <p className="notice">{tr('exactAlarmNotice')}</p>
                <button onClick={async () => applyNativeNotifState(
                  await nativeCall('openNativeExactAlarmSettings',),
                )}>
                  <Icon name="bell" size={18} /> {tr('exactAlarmButton')}
                </button>
              </>
            )}
            <p className="notice">{tr(nativeNotif ? 'nativeNotifLimits' : 'notifLimits')}</p>
          </>)}
          <div className="row onboarding-actions">
            {step > 0 && (
              <button className="onboarding-back" onClick={back}>
                ← {tr('back')}
              </button>
            )}
            <button className="onboarding-skip" onClick={advance}>{tr('onboardingSkip')}</button>
            <button className="primary onboarding-next" onClick={advance}>
              {onboardingLib.isLastOnboardingStep(step) ? tr('onboardingStart') : tr('onboardingNext')}
            </button>
          </div>
        </section>
      </div>
    );
}
