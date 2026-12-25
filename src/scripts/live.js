import './vault.js';
import { onTouch } from './actor.js';

/* The dealer in the hero deals a card whenever he is pointed at or tapped. */
onTouch('.hero__art--act', 40, 2200);
