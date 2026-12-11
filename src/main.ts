import { mount } from 'svelte';
import 'katex/dist/katex.min.css';
import App from './ui/App.svelte';
import './ui/theme.css';
import './ui/board.css';

const target = document.getElementById('app');
if (!target) throw new Error('Élément #app introuvable');

export default mount(App, { target });
