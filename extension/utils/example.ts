import type { Collection, ProjectAction, ProjectAssertion } from '@pingpong-js/core';
import { saveSuite } from './suites';

/** Older versions added an example with this id on their first start */
export const OLD_EXAMPLE = 'default-sitemap-collection';

const is = (expression: string, operator: string, value?: string): ProjectAssertion => ({ expression, operator, ...(value !== undefined && { value }) });
const save = (name: string, expression: string): ProjectAction => ({ type: 'set-variable', phase: 'after-response', selector: { expression, method: 'jsonq' }, variable: { name, scope: 'runtime' } });

/** A small collection to look at: folders, checks, values that go from one request to the next, and a suite. LeMock is a free service that only answers GET. */
export function exampleCollection(newId: () => string): Collection {
  const now = Date.now();
  const get = (name: string, path: string, assertions: ProjectAssertion[], actions: ProjectAction[] = []) => ({
    id: newId(), type: 'request', name, method: 'GET', url: `{{shop_url}}${path}`, headers: {}, auth: { type: 'inherit' }, body: '', assertions: [is('res.status', 'eq', '200'), ...assertions], actions, createdAt: now, updatedAt: now,
  });
  const folder = (name: string, requests: object[]) => ({ id: newId(), type: 'folder', name, requests, folders: [] });
  const products = [
    get('List products', '/products?limit=5', [is('res.body.data[0].name', 'isDefined')], [save('product_id', 'res.body.data[0].id')]),
    get('Get product', '/products/{{product_id}}', [is('res.body.id', 'eq', '{{product_id}}'), is('res.body.price', 'gt', '0')]),
  ];
  const orders = [
    get('List orders', '/orders?limit=5', [is('res.body.data[0].id', 'isDefined')], [save('order_id', 'res.body.data[0].id')]),
    get('Get order', '/orders/{{order_id}}', [is('res.body.id', 'eq', '{{order_id}}'), is('res.body.status', 'isDefined')], [save('customer_id', 'res.body.customer_id')]),
    get('Get customer', '/customers/{{customer_id}}', [is('res.body.id', 'eq', '{{customer_id}}')]),
  ];
  const collection = {
    id: newId(), name: 'Example shop', description: 'A made-up shop at lemock.dev. The lists save an id, and the requests after them use it.',
    variables: [{ key: 'shop_url', value: 'https://api.lemock.dev', enabled: true }], requests: [folder('Products', products), folder('Orders', orders)], folders: [], createdAt: now, updatedAt: now,
  };
  return saveSuite(collection, undefined, { name: 'Follow an order', description: 'From the list of orders to the customer.', onFailure: 'stop', requests: orders }).collection;
}
