/**
 * Le texte de la balise de visite, collée dans `index.html` par `vite.config.ts` (décision #889).
 *
 * Elle compte la visite avant le téléchargement du jeu, et c'est le seul émetteur qui sache dire si
 * le joueur est déjà venu : il garde pour cela LE JOUR de la première visite, et rien d'autre.
 *
 * Règles de la CNIL pour s'en servir sans bandeau, tenues ici : la date expire au bout de
 * `FIRST_VISIT_LIFETIME_DAYS` sans être prolongée, elle ne part jamais (seul un palier part), et le
 * joueur qui refuse les statistiques n'envoie rien et ne garde rien.
 * https://www.cnil.fr/fr/mesurer-la-frequentation-de-vos-sites-web-et-de-vos-applications
 *
 * Écrit à la main en vieux JavaScript : ce texte n'est pas compilé, et il tourne sur un navigateur
 * trop ancien pour le jeu. Aucun import hors du contrat : `vite.config.ts` charge ce fichier.
 */

import { LANGUAGE_STORAGE_KEY } from "../i18n/storage-key";
import {
  FIRST_VISIT_LIFETIME_DAYS,
  FIRST_VISIT_STORAGE_KEY,
  NARROW_SCREEN_BUCKET,
  ReturnBucket,
  SCREEN_BUCKETS,
  STATISTICS_REFUSED_STORAGE_KEY,
  TELEMETRY_ENDPOINT,
  TELEMETRY_PLATFORM_HOSTS,
  VISIT_BEACON_FLAG,
} from "./telemetry-contract";

export function visitBeaconScript(version: string): string {
  const text = JSON.stringify;
  return `(function(){try{
var host=location.hostname,platform=null,hosts=${text(TELEMETRY_PLATFORM_HOSTS)};
for(var i=0;i<hosts.length;i++){if(host.indexOf(hosts[i][0])!==-1){platform=hosts[i][1];break;}}
if(!platform)return;
var store=null,language=null,returning=null,today=new Date().toISOString().slice(0,10),isNew=false;
try{store=localStorage;
if(store.getItem(${text(STATISTICS_REFUSED_STORAGE_KEY)}))return;
language=store.getItem(${text(LANGUAGE_STORAGE_KEY)});
var days=Math.round((Date.parse(today)-Date.parse(store.getItem(${text(FIRST_VISIT_STORAGE_KEY)})))/864e5);
isNew=!(days>=0&&days<=${FIRST_VISIT_LIFETIME_DAYS});
returning=isNew?${text(ReturnBucket.New)}:days===0?${text(ReturnBucket.SameDay)}:days<=7?${text(ReturnBucket.Week)}:${text(ReturnBucket.Later)};
}catch(e){}
var width=screen.width,bucket=${text(NARROW_SCREEN_BUCKET)},buckets=${text(SCREEN_BUCKETS)};
for(var j=0;j<buckets.length;j++){if(width>=buckets[j][0]){bucket=buckets[j][1];break;}}
var body=JSON.stringify({kind:"session",build:${text(version)},platform:platform,payload:{uiLanguage:language,inputSource:null,screen:bucket,referrer:document.referrer||null,returning:returning,screens:{},actions:{},first:true}});
if(navigator.sendBeacon&&navigator.sendBeacon(${text(TELEMETRY_ENDPOINT)},body)){window[${text(VISIT_BEACON_FLAG)}]=true;
if(isNew)store.setItem(${text(FIRST_VISIT_STORAGE_KEY)},today);}
}catch(e){}})();`;
}
