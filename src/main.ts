import './style.css';
import { appTitle } from './domain/appTitle';

const app = document.querySelector<HTMLDivElement>('#app');

if (app) {
  const heading = document.createElement('h1');
  heading.textContent = appTitle();
  app.replaceChildren(heading);
}
