# Integrazione dei campi SEO in Strapi

13 ottobre 2026. Proposta per Strapi 5.12.6, basata sul commit `b56b114aa0085f2916963051eaa59796962076e9` di `Marcocobra/slot-strapi`. Il branch `codex/seo-local-2026-10-13` è destinato alla revisione. La pubblicazione del branch non attiva i campi nel CMS online: serve un successivo rilascio del backend, da collaudare prima su un database separato.

## Campi aggiunti

I campi scalari opzionali sono `meta_title` di tipo string e `meta_description` di tipo text. Sono stati aggiunti soltanto quelli mancanti nei seguenti 17 modelli:

`blog`, `guide`, `slot-provider`, `provider-page`, `live-statistic`, `live-games-post`, `poker`, `sport`, `casino`, `slot-review`, `guide-and-news-page`, `new-slot`, `news-and-preview`, `slot-content-page`, `privacy-policy`, `cookie-policy`, `terms-and-condition`.

Gli attributi, gli slug, le relazioni e i campi SEO già presenti sono conservati. I tipi TypeScript sono aggiornati. Non ci sono aggiornamenti di dipendenze o script di migrazione dei dati reali.

## SEO delle pagine generali

La nuova raccolta `page-seo` contiene `page_key`, `meta_title` e `meta_description`, con bozze e pubblicazione. Le chiavi ammesse sono `home`, `contact`, `casinoLive`, `previews`, `guideHub`, `reviewHub`.

La route REST espone solo `find`. Il codice non apre permessi Public. Il frontend deve usare dal server un token limitato a `api::page-seo.page-seo.find`, configurato nel gestore dei segreti dell'hosting. Le bozze devono restare escluse dalle pagine pubbliche. La raccolta è separata dai messaggi Contact.

Esempio di lettura della versione pubblicata:

```text
GET /api/page-seos?filters[page_key][$eq]=home&fields[0]=meta_title&fields[1]=meta_description&status=published
Authorization: Bearer <token di sola lettura, conservato sul server>
```

Per gli altri modelli usare i campi scalari nella risposta REST Strapi 5. Se una query applica `fields`, includere entrambi i campi. Non serve un `populate` per questi campi scalari.

## Contratto con il frontend

Il titolo manuale è completo e non riceve un altro suffisso brand. Titolo e description hanno fallback indipendenti quando il rispettivo valore è vuoto. I valori manuali non vengono troncati automaticamente. Title HTML, Open Graph e Twitter devono essere coerenti.

La lettura dei campi non deve cambiare H1, corpo del contenuto, slug, immagini, canonical o policy robots. Conservare i noindex delle anteprime. Salvare una bozza non cambia la pagina pubblica; pubblicare deve aggiornare la versione servita secondo la strategia di cache verificata nel frontend reale.

## Firma degli articoli del blog

Aggiornamento del 16 dicembre 2026. In **Content Manager → Autori blog** creare una sola scheda per persona. Inserire `name` (massimo 120 caratteri), `slug` univoco e `bio` (massimo 1.000 caratteri). Aggiungere la foto autorizzata in `photo` e i profili verificati in `external_links`. Ogni link richiede un `url` HTTPS e può avere una `label`. Foto e link si possono completare in seguito. Pubblicare solo dati destinati al sito.

Pubblicare il profilo, poi scegliere `author` in **Content Manager → Blog** su ogni articolo attribuito dalla redazione e pubblicare il post. Il salvataggio in bozza lascia invariata la versione pubblica. La pubblicazione delle successive modifiche al profilo aggiorna la relazione per tutti gli articoli collegati. Il ritiro del profilo rende nullo il collegamento pubblico. Se l’attribuzione va rimossa, controllare anche la firma testuale e la cache del sito.

I post esistenti restano senza assegnazioni automatiche. La firma facoltativa `author_name` rimane indipendente e disponibile senza `populate`. Mostrare `author.name` se presente, altrimenti usare una firma testuale confermata e non vuota. Se manca una firma verificata, omettere la persona. Non usare l’account del CMS o l’immagine del post come dati dell’autore.

### Letture REST

```text
GET /api/blogs/{documentId}?populate[author][populate][0]=photo&populate[author][populate][1]=external_links
GET /api/blogs?filters[slug][$eq]={postSlug}&populate[author][populate][0]=photo&populate[author][populate][1]=external_links
GET /api/blog-authors?filters[slug][$eq]={authorSlug}&populate=*
GET /api/blog-authors/{documentId}?populate=*
```

In Strapi 5 il profilo è in `data.author` sul dettaglio e in `data[i].author` sull’elenco. Con `populate=*` sul post entrano i campi scalari del profilo. Per foto e link usare la query annidata, combinando gli altri campi necessari al post con chiavi esplicite, ad esempio `populate[thumbnail]=true`. Mantenere `author_name`, `publishedAt` e `updatedAt` quando si usa una selezione `fields`.

Nel JSON-LD usare la stessa firma visibile in `Article.author` come `Person.name`. Usare lo slug per costruire `url` solo se la pagina autore è disponibile. Mappare `bio` su `description`, l’URL assoluto di `photo.url` su `image` e gli URL verificati di `external_links` su `sameAs`. Omettere le proprietà vuote. Invalidare anche le pagine degli articoli collegati quando cambia il profilo.

L’API dei profili consente solo elenco e dettaglio pubblicati. Al primo avvio, per il solo ruolo Public, ogni lettura già concessa sul blog (`find`, `findOne`) abilita l’equivalente sui profili. Eventuali revoche successive rimangono valide. Per installazioni nuove senza blog pubblico, configurare le letture necessarie esplicitamente. I token con ambito personalizzato richiedono `api::blog-author.blog-author.find` per espandere la relazione. Nessun token o ruolo editoriale viene ampliato automaticamente dal codice.

## Test locali del backend

Usare Node 22 e il lockfile del repository:

```sh
npm ci --no-audit --no-fund
NODE_ENV=test STRAPI_TELEMETRY_DISABLED=true npm run build
npx tsc --noEmit
NODE_ENV=test STRAPI_TELEMETRY_DISABLED=true node scripts/seo-integration.cjs
```

La configurazione `test` impone SQLite in `.tmp/seo-test/data.db`, upload locali e host `127.0.0.1:1340`. Lo script controlla la destinazione prima di caricare Strapi e crea solo fixture artificiali. Con `--serve` mantiene il backend disponibile per i test del frontend. Gli esiti vengono scritti nella cartella `verifica` due livelli sopra il repository.

I controlli verificano schema additivo, layout Content Manager, salva/pubblica, REST, firma facoltativa, profili condivisi, esclusione delle bozze e permessi. Il confronto degli schemi usa la base originale esplicita anche dopo la creazione del commit.

## Condizioni per un rilascio successivo

DigitalOcean indica il repository corrente, branch `main`, autodeploy attivo e un errore di autenticazione GitHub. Risolvere il collegamento GitHub prima di programmare il rilascio. Il branch di revisione deve restare separato da `main` durante il collaudo.

Il database di produzione è PostgreSQL; il test locale usa SQLite. Provare quindi l'avvio e l'aggiornamento additivo degli schemi su PostgreSQL separato, con una copia protetta e appropriata dei dati, prima del rilascio. Verificare il layout editoriale e i permessi dei ruoli usati realmente.

Prima di distribuire fare un backup verificato del database e registrare il deployment precedente. Un ripristino del vecchio codice può modificare lo schema gestito da Strapi: non affidarsi al solo revert Git per conservare i nuovi valori. Concordare e provare il ripristino del database, oppure un rollback compatibile che mantenga i campi. Nessuna di queste operazioni sulla produzione è compresa nella consegna del branch.
