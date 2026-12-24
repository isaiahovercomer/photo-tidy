import { Context } from '../../_lib/auth';
import { start } from '../../_lib/oauth';
export function onRequestGet(context: Context): Promise<Response> { return start(context, 'google'); }
