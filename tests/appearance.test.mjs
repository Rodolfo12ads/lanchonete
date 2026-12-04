import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,validAppearance,appearanceOf,sortCategories,validHours,contrastText} from '../src/appearance.mjs';
test('lojas antigas sem documento recebem padrões independentes',()=>{assert.deepEqual(appearanceOf(null),defaults());const a=defaults();a.weeklyHours.mon='Fechado';assert.equal(defaults().weeklyHours.mon,'');});
test('valida preferências, limites e campos desconhecidos',()=>{const a=defaults();assert.ok(validAppearance(a));for(const patch of [{layout:'other'},{secondaryColor:'red'},{announcement:'a'.repeat(181)},{categoryOrder:'a'.repeat(1001)},{active:true},{weeklyHours:{mon:'Fechado'}}])assert.equal(validAppearance({...a,...patch}),false);assert.deepEqual(appearanceOf({...a,id:'appearance'}),a);});
test('horários aceitam intervalo noturno e rejeitam horas inválidas',()=>{for(const v of ['','Fechado','18:00-01:00','00:00-23:59'])assert.ok(validHours(v));for(const v of ['24:00-01:00','18:60-23:00','18-23',null])assert.equal(validHours(v),false);});
test('ordem de categorias preserva todas e ignora repetidas/desconhecidas',()=>{assert.deepEqual(sortCategories(['Bebidas','Lanches','Combos','Lanches'],'Lanches\nLanches\nInexistente'),['Lanches','Bebidas','Combos']);});
test('contraste automático da mensagem promocional',()=>{assert.equal(contrastText('#ffffff'),'#000000');assert.equal(contrastText('#000000'),'#ffffff');});
