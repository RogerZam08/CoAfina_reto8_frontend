import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INVENTORY_ABSENT, inventoryClause, inventoryTag, isPublicDomainLicense,
  licenseStatement, photoSourceLink, primarySourceLink,
} from './attribution';

const commonsOnly = {
  inventory_number: '', license: 'CC BY 3.0', credits: 'Sean Pathasema / Birmingham Museum of Art',
  source_url: 'https://commons.wikimedia.org/wiki/File:Cocijo.jpg',
  commons_url: 'https://commons.wikimedia.org/wiki/File:Cocijo.jpg',
  museum: { id: 'birmingham' as const, name: 'Birmingham Museum of Art', country: 'Estados Unidos' },
};
const institutional = {
  ...commonsOnly, inventory_number: '1965.33',
  source_url: 'https://www.artsbma.org/collection/urn-representing-cosijo-the-god-of-rain/',
};

test('un inventario ausente se dice ausente, no se inventa', () => {
  assert.equal(inventoryTag(commonsOnly), INVENTORY_ABSENT);
  assert.equal(inventoryClause(commonsOnly), 'sin número de inventario publicado');
  assert.equal(inventoryTag(institutional), 'Inv. 1965.33');
  assert.equal(inventoryClause(institutional), 'con inventario 1965.33');
});

test('CC BY no se llama dominio público y exige crédito', () => {
  assert.equal(isPublicDomainLicense('CC BY 3.0'), false);
  assert.equal(isPublicDomainLicense('CC0 1.0'), true);
  assert.equal(isPublicDomainLicense('CC0'), true);
  assert.match(licenseStatement(commonsOnly), /bajo licencia CC BY 3\.0 \(atribución: Sean Pathasema/);
  assert.doesNotMatch(licenseStatement(commonsOnly), /dominio público/);
  assert.equal(licenseStatement({ license: 'CC0 1.0', credits: 'x' }), 'como dominio público (CC0 1.0)');
});

test('un enlace a Commons no se rotula «catálogo oficial»', () => {
  const only = primarySourceLink(commonsOnly);
  assert.equal(only.institutional, false);
  assert.match(only.label, /Commons/);
  assert.equal(photoSourceLink(commonsOnly), null);

  const inst = primarySourceLink(institutional);
  assert.equal(inst.label, 'Ver catálogo oficial');
  assert.equal(photoSourceLink(institutional)?.href, commonsOnly.commons_url);
});
