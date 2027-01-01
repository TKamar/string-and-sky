import { EPISODES } from '../../lib/episodes.js';
export const getStaticPaths = () => EPISODES.map((e) => ({ params: { id: e.id }, props: { e } }));
export const GET = ({ props }) => new Response(JSON.stringify(props.e), { headers: { 'Content-Type': 'application/json' } });
