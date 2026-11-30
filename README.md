# Burn elements

A simple web extension which allows you to remove web elements with a simple click of a button.

https://github.com/user-attachments/assets/a75f5f8b-91af-4dab-92b1-5f0b435ba8a9

## How to use
Just enable the burning mode when clicking the extension icon, then select the element you want to remove and simply click it to burn it. After burning - it's completely gone! 

It remembers what you have burned, so no need to do it again in the future. 

In case you want to return burned elements, simply click the **Restore all** button in the Fire extinguisher section in the extension's pop up menu.

## How to download
Simply go to the <a href="https://github.com/GogoManev/burn-elements/releases"> Releases</a> page and grab the latest version for your browser.

After that, go to the extensions page on your browser and select the option to install it from a file. **Note:** You may need to turn on debugging mode in some browsers.

## How to compile it myself
Download the source code, extract it and then go to the root folder of the extension.

From there, you would want to run these command:
```
npm install
npx wxt build
```
For Firefox you would want to run this command instead:
```
npx wxt build -b firefox
```
If you want to package it into a zip file to download into your browser, use:
```
npx wxt zip
```
For Firefox:
```
npx wxt zip -b firefox
```
