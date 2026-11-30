import {defineConfig} from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: ({browser, manifestVersion}) => ({
    name: 'Burn Elements',
    permissions: ['storage', 'activeTab', ...(manifestVersion === 3 ? ['scripting'] : [])],
    browser_specific_settings: browser === 'firefox' ? {
      gecko: {
        id: '{ea716772-6cba-4d58-b996-a0e60d34ab12}',
        data_collection_permissions: {required: ['none']},
      },
    } : undefined,
  }),
});
