import { mount } from 'svelte';
import Toolbar from './Toolbar.svelte';

if (!document.getElementById('html-marker-toolbar')) {
  mount(Toolbar, { target: document.body });
}