import helmet from 'helmet';
export const security = production => helmet({
  referrerPolicy: {policy: 'no-referrer'},
  strictTransportSecurity: production ? undefined : false,
  contentSecurityPolicy: {directives: {upgradeInsecureRequests: production ? [] : null, mediaSrc: ["'self'"], formAction: ["'self'"]}}
});
