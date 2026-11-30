import {defineConfig} from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: ({manifestVersion}) => ({
    permissions: ['storage', 'activeTab', ...(manifestVersion === 3 ? ['scripting'] : [])],
    action: {default_title: 'Select an element to remove'},
    name: "Burn Elements",
    description: "Extension for removing web elements off a page",
  }),
});
