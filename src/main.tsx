import { CHARTS_NAMESPACE, CHARTS_RESOURCES } from '@adecore/charts';
import { UIProvider } from '@adecore/ui';
import { FORMAT_LANGUAGE, setFormatSource } from '@adecore/ui/format';
import '@fontsource-variable/geist';
import i18next from 'i18next';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { resumeLogin } from './state/homey';
import { startTheme } from './state/theme';
import './styles.css';

const i18n = i18next.createInstance();

void i18n.init({ lng: 'nl', fallbackLng: 'en', resources: {}, interpolation: { escapeValue: false }, initAsync: false });

for (const [language, words] of Object.entries(CHARTS_RESOURCES)) {
    i18n.addResourceBundle(language, CHARTS_NAMESPACE, words);
}

setFormatSource({
    language: () => 'nl',
    region: () => FORMAT_LANGUAGE,
    subscribe: () => () => {}
});

const root = document.getElementById('root');

if (root === null) {
    throw new Error('index.html has no #root.');
}

startTheme();
void resumeLogin();

createRoot(root).render(
    <UIProvider i18n={i18n}>
        <App />
    </UIProvider>
);
