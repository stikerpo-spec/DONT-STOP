(() => {
  'use strict';

  const STORAGE_KEY = 'dontstop.language';
  const VALID = new Set(['en', 'de', 'fr']);
  const LOCALE = { en: 'en-US', de: 'de-DE', fr: 'fr-FR' };
  const maps = { en: new Map(), de: new Map(), fr: new Map() };

  // Each row is: original German text, English text, French text.
  // German text is also the fallback source for older game content.
  const rows = [
    ['EINFAHRT INS SKYLINE-VIERTEL','ENTERING SKYLINE DISTRICT','ENTRÉE DANS LE QUARTIER DES TOURS'],
    ['EINFAHRT IN DAS INDUSTRIEGEBIET','ENTERING INDUSTRIAL DISTRICT','ENTRÉE DANS LA ZONE INDUSTRIELLE'],
    ['NEON CITY ERREICHT','ENTERING NEON CITY','ENTRÉE DANS NEON CITY'],
    ['SKYLINE-VIERTEL','SKYLINE DISTRICT','QUARTIER DES TOURS'],
    ['INDUSTRIEGEBIET','INDUSTRIAL DISTRICT','ZONE INDUSTRIELLE'],
    ['⚙ SETTINGS','⚙ SETTINGS','⚙ PARAMÈTRES'],
    ['DISCORD BEITRETEN','JOIN DISCORD','REJOINDRE DISCORD'],
    ['Hauptmenü','Main menu','Menu principal'],
    ['← ZURÜCK','← BACK','← RETOUR'],
    ['▶ SPIEL','▶ PLAY','▶ JOUER'],
    ['🔐 ADMIN','🔐 ADMIN','🔐 ADMIN'],
    ['GARAGE & PROGRESSION','GARAGE & PROGRESSION','GARAGE & PROGRESSION'],
    ['DEIN FORTSCHRITT','YOUR PROGRESS','VOTRE PROGRESSION'],
    ['Werde schneller. Weiche besser aus.','Get faster. Dodge smarter.','Gagnez en vitesse. Esquivez mieux.'],
    ['Hier schaltest du Level, Runner und Welten frei. Verbessere deine Ausrüstung und sieh genau, was jedes Upgrade im Spiel bewirkt.','Unlock levels, runners and worlds here. Upgrade your gear and see exactly how each upgrade affects the game.','Débloquez des niveaux, des coureurs et des mondes. Améliorez votre équipement et découvrez les effets de chaque amélioration.'],
    ['▶ RUN STARTEN','▶ START RUN','▶ LANCER UNE PARTIE'],
    ['UPGRADES ANSEHEN ↓','VIEW UPGRADES ↓','VOIR LES AMÉLIORATIONS ↓'],
    ['🎯 LEVEL 1–20','🎯 LEVELS 1–20','🎯 NIVEAUX 1–20'],
    ['Schalte Level nacheinander frei. Höhere Level bringen mehr Tempo und gelegentliche Doppel-Hindernisse.','Unlock levels one by one. Higher levels bring more speed and occasional double obstacles.','Débloquez les niveaux dans l’ordre. Les niveaux supérieurs accélèrent le jeu et ajoutent parfois des obstacles doubles.'],
    ['LOOT VAULT','LOOT VAULT','COFFRE À BUTIN'],
    ['🎁 TRUHEN ÖFFNEN','🎁 OPEN CHESTS','🎁 OUVRIR LES COFFRES'],
    ['Jede Truhe enthält eine zufällige Belohnung. Beobachte den Roll und finde heraus, was du ziehst.','Every chest contains a random reward. Watch the roll to see what you win.','Chaque coffre contient une récompense aléatoire. Regardez le tirage pour découvrir votre gain.'],
    ['🧍 AVATAR GARAGE','🧍 AVATAR GARAGE','🧍 GARAGE DES AVATARS'],
    ['Kaufe neue Runner und rüste deinen Lieblingscharakter aus. Der gewählte Runner erscheint im Spiel.','Buy new runners and equip your favourite character. Your selected runner appears in the game.','Achetez de nouveaux coureurs et équipez votre personnage préféré. Le coureur choisi apparaîtra dans le jeu.'],
    ['🗺️ WELTEN','🗺️ WORLDS','🗺️ MONDES'],
    ['Neue Umgebungen werden durch deinen Level-Fortschritt freigeschaltet.','New environments unlock as you progress through the levels.','De nouveaux environnements se débloquent au fil de votre progression.'],
    ['Optische Effekte für deinen Runner. Ein Trail kann jederzeit gewechselt werden.','Visual effects for your runner. You can change your trail at any time.','Des effets visuels pour votre coureur. Vous pouvez changer de traînée à tout moment.'],
    ['✨ TRAILS','✨ TRAILS','✨ TRAÎNÉES'],
    ['🧰 UPGRADES','🧰 UPGRADES','🧰 AMÉLIORATIONS'],
    ['Jedes Upgrade hat einen sichtbaren Effekt im Run. Der Preis steigt mit jedem Level.','Every upgrade has a visible effect during a run. Prices increase with each level.','Chaque amélioration a un effet visible pendant une course. Le prix augmente à chaque niveau.'],
    ['🎁 TAGESBELOHNUNG & MISSIONEN','🎁 DAILY REWARDS & MISSIONS','🎁 RÉCOMPENSES QUOTIDIENNES & MISSIONS'],
    ['Hol dir eine feste Tagesbelohnung und verdiene Coins mit klaren Zielen.','Claim a daily reward and earn coins by completing missions.','Récupérez une récompense quotidienne et gagnez des pièces en accomplissant des missions.'],
    ['🎮 SPIELMODI','🎮 GAME MODES','🎮 MODES DE JEU'],
    ['Wähle einen Modus. Jeder Modus startet direkt mit den passenden Regeln.','Choose a mode. Each mode starts with its own rules.','Choisissez un mode. Chaque mode démarre avec ses propres règles.'],
    ['🏆 ACHIEVEMENTS','🏆 ACHIEVEMENTS','🏆 SUCCÈS'],
    ['Deine Erfolge werden automatisch erkannt und gespeichert.','Your achievements are tracked and saved automatically.','Vos succès sont suivis et enregistrés automatiquement.'],
    ['🌟 SEASON 1 · NEON CITY','🌟 SEASON 1 · NEON CITY','🌟 SAISON 1 · NEON CITY'],
    ['Sammle Season-XP durch deine Runs und arbeite dich bis Level 25 hoch.','Earn season XP by playing runs and work your way up to level 25.','Gagnez de l’XP de saison pendant vos courses et progressez jusqu’au niveau 25.'],
    ['Setze deinen normalen Fortschritt zurück und erhalte dauerhafte Gems.','Reset your regular progress and receive permanent gems.','Réinitialisez votre progression normale et recevez des gemmes permanentes.'],
    ['LANGZEIT-FORTSCHRITT','LONG-TERM PROGRESS','PROGRESSION À LONG TERME'],
    ['Dein Spielstand wird lokal auf diesem Gerät gespeichert. Deine Runner und Trails bleiben auch nach einem Prestige freigeschaltet.','Your save is stored locally on this device. Your runners and trails stay unlocked even after a Prestige reset.','Votre sauvegarde est stockée localement sur cet appareil. Vos coureurs et traînées restent débloqués même après un Prestige.'],
    ['DEIN MENÜ','YOUR MENU','VOTRE MENU'],
    ['Alles Wichtige an einem Ort.','Everything you need in one place.','Tout ce dont vous avez besoin au même endroit.'],
    ['SPIELEN','PLAY','JOUER'],
    ['Starte einen neuen Run und knack deinen Rekord.','Start a new run and beat your high score.','Lancez une course et battez votre record.'],
    ['GARAGE & UPGRADES','GARAGE & UPGRADES','GARAGE & AMÉLIORATIONS'],
    ['Verbessere deinen Runner und schalte neue Welten frei.','Upgrade your runner and unlock new worlds.','Améliorez votre coureur et débloquez de nouveaux mondes.'],
    ['TRUHEN ÖFFNEN','OPEN CHESTS','OUVRIR LES COFFRES'],
    ['Dreh den Loot-Roll und sichere dir zufällige Belohnungen.','Spin the loot roll and earn random rewards.','Lancez le tirage et gagnez des récompenses aléatoires.'],
    ['DEIN FORTSCHRITT','YOUR PROGRESS','VOTRE PROGRESSION'],
    ['AKTIVE WELT','ACTIVE WORLD','MONDE ACTUEL'],
    ['BESTZEIT','BEST TIME','MEILLEUR TEMPS'],
    ['FORTSCHRITT ANSEHEN ↗','VIEW PROGRESS ↗','VOIR LA PROGRESSION ↗'],
    ['TAGESBELOHNUNG','DAILY REWARD','RÉCOMPENSE QUOTIDIENNE'],
    ['Deine Belohnung wartet','Your reward is waiting','Votre récompense vous attend'],
    ['Hol dir heute deinen Daily Reward.','Claim your daily reward today.','Récupérez votre récompense du jour.'],
    ['REWARD ANSEHEN ↗','VIEW REWARD ↗','VOIR LA RÉCOMPENSE ↗'],
    ['RUN FORTSETZEN','RESUME RUN','REPRENDRE LA COURSE'],
    ['Heute bereits abgeholt ✓','Already claimed today ✓','Déjà récupérée aujourd’hui ✓'],
    ['Morgen gibt es den nächsten Daily Reward.','Your next daily reward will be available tomorrow.','Votre prochaine récompense quotidienne sera disponible demain.'],
    ['Tage Daily-Streak · heute abholen.','day daily streak · claim yours today.','jours de série quotidienne · récupérez-la aujourd’hui.'],
    ['OFFIZIELLER DOWNLOAD','OFFICIAL DOWNLOAD','TÉLÉCHARGEMENT OFFICIEL'],
    ['SPIEL HERUNTERLADEN','DOWNLOAD THE GAME','TÉLÉCHARGER LE JEU'],
    ['Wähle die Version für dein Gerät.','Choose the version for your device.','Choisissez la version pour votre appareil.'],
    ['Installiere DON’T STOP auf deinem PC und starte direkt deinen nächsten Run.','Install DON’T STOP on your PC and jump straight into your next run.','Installez DON’T STOP sur votre PC et lancez directement votre prochaine course.'],
    ['WINDOWS HERUNTERLADEN','DOWNLOAD FOR WINDOWS','TÉLÉCHARGER POUR WINDOWS'],
    ['Installiere die Android-App und spiele DON’T STOP auch unterwegs.','Install the Android app and play DON’T STOP wherever you go.','Installez l’application Android et jouez à DON’T STOP où que vous soyez.'],
    ['ANDROID HERUNTERLADEN','DOWNLOAD FOR ANDROID','TÉLÉCHARGER POUR ANDROID'],
    ['Nutzungsbedingungen','Terms of Service','Conditions d’utilisation'],
    ['Datenschutzerklärung','Privacy Policy','Politique de confidentialité'],
    ['ALLE VERSIONEN & ÄNDERUNGSPROTOKOLLE ↗','ALL VERSIONS & CHANGELOGS ↗','TOUTES LES VERSIONS ET NOTES DE VERSION ↗'],
    ['HAUPTMENÜ','MAIN MENU','MENU PRINCIPAL'],
    ['DON’T STOP Spielarena',"DON’T STOP game arena","Arène de jeu DON’T STOP"],
    ['Nach links','Move left','Aller à gauche'],
    ['Nach rechts','Move right','Aller à droite'],
    ['Springen','Jump','Sauter'],
    ['GESPEICHERT','SAVED','ENREGISTRÉ'],
    ['SAVE FEHLER','SAVE ERROR','ERREUR DE SAUVEGARDE'],
    ['LINKS','LEFT','GAUCHE'],
    ['MITTE','MIDDLE','CENTRE'],
    ['RECHTS','RIGHT','DROITE'],
    ['FREI','CLEAR','LIBRE'],
    ['GEFAHR','DANGER','DANGER'],
    ['SPURÜBERSICHT · GELB = COIN · ROT = HINDERNIS','LANE OVERVIEW · YELLOW = COIN · RED = OBSTACLE','APERÇU DES VOIES · JAUNE = PIÈCE · ROUGE = OBSTACLE'],
    ['ACHTUNG','WARNING','ATTENTION'],
    ['BIS ZUM HINDERNIS','UNTIL OBSTACLE','AVANT L’OBSTACLE'],
    ['WECHSLE NACH','MOVE TO','ALLEZ À'],
    ['SCHILD AKTIV','SHIELD ACTIVE','BOUCLIER ACTIVÉ'],
    ['ÜBRIG','REMAINING','RESTANT'],
    ['GETROFFEN!','HIT!','TOUCHÉ !'],
    ['DU WURDEST GETROFFEN','YOU WERE HIT','VOUS AVEZ ÉTÉ TOUCHÉ'],
    ['COIN-MAGNET · COIN GESAMMELT','COIN MAGNET · COIN COLLECTED','AIMANT À PIÈCES · PIÈCE RAMASSÉE'],
    ['+ COIN','+ COIN','+ PIÈCE'],
    ['PERFEKT AUSGEWICHEN','PERFECT DODGE','ESQUIVE PARFAITE'],
    ['NEUER REKORD!','NEW HIGH SCORE!','NOUVEAU RECORD !'],
    ['Coins gesammelt:','Coins collected:','Pièces collectées :'],
    ['Ausgewichen:','Dodged:','Esquives :'],
    ['Schilde genutzt:','Shields used:','Boucliers utilisés :'],
    ['Run gespeichert. Drücke RUN FORTSETZEN.','Run saved. Press RESUME RUN.','Course sauvegardée. Appuyez sur REPRENDRE LA COURSE.'],
    ['Gespeicherter Run: Level','Saved run: Level','Course sauvegardée : niveau'],
    ['Sekunden','seconds','secondes'],
    ['Weiche echten Straßenhindernissen aus, sammle Coins und werde immer besser.','Dodge realistic traffic obstacles, collect coins and keep improving.','Évitez les obstacles de circulation, ramassez des pièces et progressez.'],
    ['RUN FORTSETZEN','RESUME RUN','REPRENDRE'],
    ['PC: ← → / A D · Springen: ↑ / W / Leertaste · Handy: Buttons oder Wischen','PC: ← → / A D · Jump: ↑ / W / Space · Mobile: buttons or swipe','PC : ← → / A D · Saut : ↑ / W / Espace · Mobile : boutons ou balayage'],
    ['Grafik konnte nicht initialisiert werden.','Graphics could not be initialized.','Impossible d’initialiser les graphismes.'],
    ['NOCHMAL','PLAY AGAIN','REJOUER'],
    ['NORMAL','NORMAL','NORMAL'],
    ['SCHNELL','FAST','RAPIDE'],
    ['HART','HARD','DIFFICILE'],
    ['EXTREM','EXTREME','EXTRÊME'],
    ['NERVEN','NERVE-RACKING','INTENSE'],
    ['RISKANT','RISKY','RISQUÉ'],
    ['LEVEL','LEVEL','NIVEAU'],
    ['PUNKTE','SCORE','SCORE'],
    ['COIN-MULTIPLIKATOR','COIN MULTIPLIER','MULTIPLICATEUR DE PIÈCES'],
    ['Mehr Coins für eingesammelte Münzen und erfolgreiche Ausweichmanöver.','Earn more coins from collected coins and successful dodges.','Gagnez plus de pièces grâce aux pièces ramassées et aux esquives réussies.'],
    ['Bis zu 4× Coin-Belohnung.','Up to 4× coin rewards.','Jusqu’à 4× de récompenses en pièces.'],
    ['COIN-MAGNET','COIN MAGNET','AIMANT À PIÈCES'],
    ['Sammelt Coins auch aus einer benachbarten Spur ein.','Collects coins from an adjacent lane too.','Ramasse aussi les pièces dans une voie adjacente.'],
    ['Sammelt Coins aus Nachbarspuren.','Collects coins from adjacent lanes.','Ramasse les pièces dans les voies voisines.'],
    ['SCHILD','SHIELD','BOUCLIER'],
    ['Fängt einen Treffer pro Schild-Level und Run ab.','Blocks one hit per shield level in each run.','Bloque un impact par niveau de bouclier et par course.'],
    ['Ein zusätzlicher Treffer-Puffer pro Level.','One additional hit buffer per level.','Une protection supplémentaire par niveau.'],
    ['Bremst das Spiel kurz, wenn ein Hindernis in deiner Spur nahekommt.','Briefly slows the game when an obstacle approaches your lane.','Ralentit brièvement le jeu lorsqu’un obstacle approche de votre voie.'],
    ['Mehr Zeit bei nahenden Hindernissen.','More time to react to approaching obstacles.','Plus de temps pour réagir aux obstacles qui approchent.'],
    ['Verlängert deinen Sprung und hilft beim Überwinden von Hindernissen.','Extends your jump to help clear obstacles.','Prolonge votre saut pour franchir les obstacles.'],
    ['Längeres Sprungfenster.','Longer jump window.','Fenêtre de saut prolongée.'],
    ['Der klassische Runner.','The classic runner.','Le coureur classique.'],
    ['Ein schneller Look für deine Runs.','A fast look for your runs.','Un style rapide pour vos courses.'],
    ['Der Coin-Sammler.','The coin collector.','Le collectionneur de pièces.'],
    ['Leise und schnell unterwegs.','Quiet and quick on the move.','Silencieux et rapide.'],
    ['Ein Runner aus der Zukunft.','A runner from the future.','Un coureur venu du futur.'],
    ['Ein seltener Endgame-Runner.','A rare endgame runner.','Un coureur rare de fin de jeu.'],
    ['Die klassische Startwelt.','The classic starting world.','Le monde de départ classique.'],
    ['Neon und Nachtverkehr.','Neon lights and nighttime traffic.','Néons et circulation nocturne.'],
    ['Sandige Straßen und warme Farben.','Sandy roads and warm colours.','Routes sablonneuses et couleurs chaudes.'],
    ['Schnee, Kälte und klare Sicht.','Snow, cold and clear visibility.','Neige, froid et visibilité dégagée.'],
    ['Eine futuristische Stadt.','A futuristic city.','Une ville futuriste.'],
    ['Die letzte freischaltbare Welt.','The final unlockable world.','Le dernier monde à débloquer.'],
    ['100 AUSWEICHMANÖVER','100 DODGES','100 ESQUIVES'],
    ['Weiche insgesamt 100 Hindernissen aus.','Dodge 100 obstacles in total.','Esquivez 100 obstacles au total.'],
    ['500 AUSWEICHMANÖVER','500 DODGES','500 ESQUIVES'],
    ['Weiche insgesamt 500 Hindernissen aus.','Dodge 500 obstacles in total.','Esquivez 500 obstacles au total.'],
    ['Sammle 5.000 Coins.','Collect 5,000 coins.','Ramassez 5 000 pièces.'],
    ['ZWEI MINUTEN','TWO MINUTES','DEUX MINUTES'],
    ['Spiele insgesamt 120 Sekunden.','Play for a total of 120 seconds.','Jouez pendant 120 secondes au total.'],
    ['Erreiche 10.000 Punkte in einem Run.','Reach 10,000 points in a single run.','Atteignez 10 000 points en une seule course.'],
    ['Schalte Level 10 frei.','Unlock level 10.','Débloquez le niveau 10.'],
    ['Schalte Level 20 frei.','Unlock level 20.','Débloquez le niveau 20.'],
    ['Starte deinen ersten Run.','Complete your first run.','Terminez votre première course.'],
    ['Besitze 100.000 Coins.','Own 100,000 coins.','Possédez 100 000 pièces.'],
    ['Besitze 1.000.000 Coins.','Own 1,000,000 coins.','Possédez 1 000 000 pièces.'],
    ['Weiche 100 Hindernissen aus.','Dodge 100 obstacles.','Esquivez 100 obstacles.'],
    ['Erreiche 10.000 Punkte.','Reach 10,000 points.','Atteignez 10 000 points.'],
    ['Erreiche Prestige 10.','Reach Prestige 10.','Atteignez le Prestige 10.'],
    ['Kostenloser Einstieg.','Free starting level.','Niveau de départ gratuit.'],
    ['Mehr Tempo, aber noch viel Platz zum Reagieren.','More speed, but still plenty of time to react.','Plus de vitesse, mais encore du temps pour réagir.'],
    ['Schnellere Runs und gelegentliche Doppel-Hindernisse.','Faster runs and occasional double obstacles.','Courses plus rapides et parfois des obstacles doubles.'],
    ['Für erfahrene Runner: präzise Spurwechsel sind wichtig.','For experienced runners: precise lane changes are essential.','Pour les coureurs expérimentés : les changements de voie précis sont essentiels.'],
    ['AUSGEWÄHLT','SELECTED','SÉLECTIONNÉ'],
    ['AUSWÄHLEN','SELECT','SÉLECTIONNER'],
    ['FREISCHALTEN','UNLOCK','DÉBLOQUER'],
    ['GESPERRT','LOCKED','VERROUILLÉ'],
    ['ALS NÄCHSTES','UP NEXT','SUIVANT'],
    ['FREI','UNLOCKED','DÉBLOQUÉ'],
    ['KOSTENLOS','FREE','GRATUIT'],
    ['Freigeschaltet','Unlocked','Débloqué'],
    ['AUSGERÜSTET','EQUIPPED','ÉQUIPÉ'],
    ['AUSRÜSTEN','EQUIP','ÉQUIPER'],
    ['KAUFEN','BUY','ACHETER'],
    ['WELT AUSWÄHLEN','SELECT WORLD','CHOISIR LE MONDE'],
    ['🔒 GESPERRT','🔒 LOCKED','🔒 VERROUILLÉ'],
    ['MAXIMAL AUSGEBAUT','FULLY UPGRADED','AMÉLIORATION MAXIMALE'],
    ['MAX LEVEL','MAX LEVEL','NIVEAU MAX'],
    ['UPGRADE KAUFEN','BUY UPGRADE','ACHETER L’AMÉLIORATION'],
    ['TRUHE ÖFFNEN','OPEN CHEST','OUVRIR LE COFFRE'],
    ['ZU WENIG COINS','NOT ENOUGH COINS','PAS ASSEZ DE PIÈCES'],
    ['KOSTEN','COST','COÛT'],
    ['Coins oder seltene Gems. Jeder Öffnungsvorgang ist zufällig.','Coins or rare gems. Every chest opening is random.','Pièces ou gemmes rares. Chaque ouverture est aléatoire.'],
    ['+ seltene Gems','+ rare gems','+ gemmes rares'],
    ['Tage in Folge · Tagesbelohnung','day streak · daily reward','jours de série · récompense quotidienne'],
    ['HEUTE ABGEHOLT','CLAIMED TODAY','RÉCUPÉRÉE AUJOURD’HUI'],
    ['REWARD ABHOLEN','CLAIM REWARD','RÉCUPÉRER LA RÉCOMPENSE'],
    ['ERLEDIGT','COMPLETED','TERMINÉ'],
    ['BELOHNUNG HOLEN','CLAIM REWARD','RÉCUPÉRER LA RÉCOMPENSE'],
    ['Eine tägliche Herausforderung mit einem festen Level. Dein Bestwert wird gespeichert.','A daily challenge with a fixed level. Your best score is saved.','Un défi quotidien avec un niveau fixe. Votre meilleur score est enregistré.'],
    ['Keine Upgrades im Run. Hier zählt deine Reaktion.','No upgrades during the run. Your reflexes are what count.','Aucune amélioration pendant la course. Seuls vos réflexes comptent.'],
    ['Bester Score:','Best score:','Meilleur score :'],
    ['STARTEN','START','DÉMARRER'],
    ['Spiele Runs, sammle XP und arbeite dich bis zum Season-Level 25 hoch.','Play runs, collect XP and work your way up to Season Level 25.','Jouez, gagnez de l’XP et progressez jusqu’au niveau de saison 25.'],
    ['Ab Level 20 kannst du neu starten und dauerhafte Gems erhalten. Deine freigeschalteten Runner und Trails bleiben erhalten.','At level 20, you can start over and earn permanent gems. Your unlocked runners and trails will remain yours.','Au niveau 20, vous pouvez recommencer et gagner des gemmes permanentes. Vos coureurs et traînées débloqués seront conservés.'],
    ['Aktuelles Prestige','Current Prestige','Prestige actuel'],
    ['LEVEL 20 BENÖTIGT','LEVEL 20 REQUIRED','NIVEAU 20 REQUIS'],
    ['PRESTIGE STARTEN','START PRESTIGE','LANCER LE PRESTIGE'],
    ['Der Admin-Code ist leider falsch.','The admin code is incorrect.','Le code admin est incorrect.'],
    ['Admin-Bereich freigeschaltet.','Admin area unlocked.','Espace admin déverrouillé.'],
    ['Gib einen Betrag von 1 bis 100.000.000 Coins ein.','Enter an amount between 1 and 100,000,000 coins.','Saisissez un montant entre 1 et 100 000 000 pièces.'],
    ['Der Coin-Stand wäre zu hoch.','That coin balance would be too high.','Le solde de pièces serait trop élevé.'],
    ['Speichern fehlgeschlagen. Prüfe den freien Speicherplatz deines Geräts.','Could not save. Check the available storage space on your device.','Échec de l’enregistrement. Vérifiez l’espace disponible sur votre appareil.'],
    ['Mission bereits eingelöst.','Mission already claimed.','Mission déjà récupérée.'],
    ['Mission ist noch nicht abgeschlossen.','Mission is not complete yet.','La mission n’est pas encore terminée.'],
    ['Mission geschafft:','Mission completed:','Mission terminée :'],
    ['Deine Tagesbelohnung hast du bereits abgeholt.','You have already claimed your daily reward.','Vous avez déjà récupéré votre récompense quotidienne.'],
    ['Dieses Upgrade ist bereits auf MAX.','This upgrade is already at MAX.','Cette amélioration est déjà au MAX.'],
    ['Level','Level','Niveau'],
    ['ausgewählt.','selected.','sélectionné.'],
    ['freigeschaltet.','unlocked.','débloqué.'],
    ['Schalte zuerst das vorherige Level frei.','Unlock the previous level first.','Débloquez d’abord le niveau précédent.'],
    ['Diese Welt wird ab Level','This world unlocks at level','Ce monde se débloque au niveau'],
    ['Du brauchst','You need','Vous avez besoin de'],
    ['Coins.','coins.','pièces.'],
    ['verbessert.','upgraded.','amélioré.'],
    ['ausgerüstet.','equipped.','équipé.'],
    ['TRUHEN-GEWINN:','CHEST REWARD:','GAIN DU COFFRE :'],
    ['Truhe geöffnet:','Chest opened:','Coffre ouvert :'],
    ['Die Belohnungen werden durchgemischt …','Mixing the rewards …','Mélange des récompenses…'],
    ['DEIN GEWINN WIRD ERMITTELT','DETERMINING YOUR REWARD','DÉTERMINATION DE VOTRE GAIN'],
    ['DAS IST IN DEINER TRUHE GEWESEN','HERE’S WHAT WAS IN YOUR CHEST','VOICI CE QUE CONTENAIT VOTRE COFFRE'],
    ['GEWINN GESICHERT','REWARD SECURED','GAIN SÉCURISÉ'],
    ['DU HAST GEWONNEN','YOU WON','VOUS AVEZ GAGNÉ'],
    ['Deine Belohnung wurde deinem Konto gutgeschrieben.','Your reward has been added to your account.','Votre récompense a été ajoutée à votre compte.'],
    ['WEITER','CONTINUE','CONTINUER'],
    ['Prestige','Prestige','Prestige'],
    ['starten? Coins, Level und Upgrades werden zurückgesetzt. Runner und Trails bleiben erhalten.','start? Coins, levels and upgrades will be reset. Runners and trails will remain unlocked.','démarrer ? Les pièces, niveaux et améliorations seront réinitialisés. Les coureurs et les traînées resteront débloqués.'],
    ['PRESTIGE','PRESTIGE','PRESTIGE'],
    ['erreicht · +','reached · +','atteint · +'],
    ['Gems.','gems.','gemmes.'],
    ['NEUES GEBIET FREIGESCHALTET','NEW AREA UNLOCKED','NOUVELLE ZONE DÉBLOQUÉE'],
    ['LEVEL 5 ERREICHT','LEVEL 5 REACHED','NIVEAU 5 ATTEINT'],
    ['Eine neue Welt wartet auf dich.','A new world is waiting for you.','Un nouveau monde vous attend.'],
    ['WELT ENTDECKEN','EXPLORE WORLD','DÉCOUVRIR LE MONDE'],
    ['Schließen','Close','Fermer'],
    ['DON’T STOP · DEVELOPER TOOLS','DON’T STOP · DEVELOPER TOOLS','DON’T STOP · OUTILS DE DÉVELOPPEMENT'],
    ['ADMIN CODE','ADMIN CODE','CODE ADMIN'],
    ['Admin-Code','Admin code','Code admin'],
    ['FREISCHALTEN','UNLOCK','DÉBLOQUER'],
    ['Gib deinen Admin-Code ein, um den Testbereich freizuschalten.','Enter your admin code to unlock the testing area.','Saisissez votre code admin pour déverrouiller la zone de test.'],
    ['🪙 COINS VERGEBEN','🪙 GIVE COINS','🪙 AJOUTER DES PIÈCES'],
    ['Gib dir Coins, um Runner, Upgrades und Truhen schneller zu testen.','Add coins to test runners, upgrades and chests faster.','Ajoutez des pièces pour tester plus rapidement les coureurs, améliorations et coffres.'],
    ['COIN-BETRAG','COIN AMOUNT','MONTANT DE PIÈCES'],
    ['z. B. 100000','e.g. 100000','ex. 100000'],
    ['COINS GUTSCHREIBEN','ADD COINS','AJOUTER DES PIÈCES'],
    ['Nur für lokale Tests. Die Freischaltung gilt bis zum Neuladen dieser Seite.','For local testing only. Access remains unlocked until this page is reloaded.','Pour les tests locaux uniquement. L’accès reste déverrouillé jusqu’au rechargement de cette page.'],
    ['Grafik konnte nicht initialisiert werden.','Graphics could not be initialized.','Impossible d’initialiser les graphismes.'],
    ['WAS IST NEU?','WHAT’S NEW?','QUOI DE NEUF ?'],
    ['UPDATE INSTALLIERT','UPDATE INSTALLED','MISE À JOUR INSTALLÉE'],
    ['ist bereit.','is ready.','est prête.'],
    ['ÄNDERUNGEN','CHANGES','MODIFICATIONS'],
    ['Fehlerbehebungen und Verbesserungen.','Bug fixes and improvements.','Corrections de bugs et améliorations.'],
    ['MEHR INFOS  +','MORE DETAILS  +','PLUS DE DÉTAILS  +'],
    ['WENIGER INFOS  −','FEWER DETAILS  −','MOINS DE DÉTAILS  −'],
    ['Weitere Informationen zu diesem Update.','More information about this update.','Plus d’informations sur cette mise à jour.'],
    ['ALLES KLAR · WEITER','GOT IT · CONTINUE','COMPRIS · CONTINUER'],
    ['UPDATE WIRD INSTALLIERT','INSTALLING UPDATE','INSTALLATION DE LA MISE À JOUR'],
    ['Neue Version','New version','Nouvelle version'],
    ['Update wird vorbereitet …','Preparing update …','Préparation de la mise à jour…'],
    ['Bitte schließe das Spiel nicht.','Please do not close the game.','Ne fermez pas le jeu.'],
    ['Update-Fortschritt','Update progress','Progression de la mise à jour'],
    ['Dein Spielstand bleibt erhalten · Bitte warte, bis der Balken voll ist.','Your save will be kept · Please wait until the bar is full.','Votre sauvegarde sera conservée · Attendez que la barre soit pleine.'],
    ['Update wird geladen …','Downloading update …','Téléchargement de la mise à jour…'],
    ['UPDATE FEHLGESCHLAGEN','UPDATE FAILED','ÉCHEC DE LA MISE À JOUR'],
    ['Das Spiel wurde nicht aktualisiert. Prüfe deine Verbindung und versuche es erneut.','The game was not updated. Check your connection and try again.','Le jeu n’a pas été mis à jour. Vérifiez votre connexion et réessayez.'],
    ['FEHLER','ERROR','ERREUR'],
    ['Unbekannter Fehler','Unknown error','Erreur inconnue'],
    ['UPDATE ERNEUT VERSUCHEN','TRY UPDATE AGAIN','RÉESSAYER LA MISE À JOUR'],
    ['Dein bisheriger Spielstand bleibt erhalten.','Your existing save will be kept.','Votre sauvegarde actuelle sera conservée.'],
    ['UPDATE LÄDT…','DOWNLOADING UPDATE…','TÉLÉCHARGEMENT…'],
    ['Update wird vorbereitet …','Preparing update …','Préparation de la mise à jour…'],
    [' von ',' of ',' sur '],
    [' geladen',' downloaded',' téléchargés'],
    ['Update-Datei wird heruntergeladen …','Downloading update file …','Téléchargement du fichier de mise à jour…'],
    ['UPDATE WIRD GELADEN','DOWNLOADING UPDATE','TÉLÉCHARGEMENT DE LA MISE À JOUR'],
    ['Die neue Android-Version wird heruntergeladen …','The new Android version is downloading …','La nouvelle version Android est en cours de téléchargement…'],
    ['DOWNLOAD ABGESCHLOSSEN','DOWNLOAD COMPLETE','TÉLÉCHARGEMENT TERMINÉ'],
    ['Android öffnet jetzt den System-Installer. Bitte bestätige dort die Installation.','Android will now open the system installer. Please confirm the installation there.','Android va ouvrir l’installateur système. Confirmez l’installation.'],
    ['Nach der Installation kannst du DON’T STOP über „Öffnen“ starten.','After installation, you can launch DON’T STOP by tapping “Open”.','Après l’installation, vous pourrez lancer DON’T STOP en appuyant sur « Ouvrir ».'],
    ['INSTALLATION WIRD GESTARTET','STARTING INSTALLATION','DÉMARRAGE DE L’INSTALLATION'],
    ['Die neue Version wird eingerichtet. DON’T STOP startet danach automatisch neu.','The new version is being installed. DON’T STOP will restart automatically afterwards.','La nouvelle version est en cours d’installation. DON’T STOP redémarrera automatiquement ensuite.'],
    ['Die neue Windows-Version wird heruntergeladen …','The new Windows version is downloading …','La nouvelle version Windows est en cours de téléchargement…'],
    ['UPDATE WIRD GEÖFFNET','OPENING UPDATE','OUVERTURE DE LA MISE À JOUR'],
    ['Der Download wird im Browser gestartet.','The download is starting in your browser.','Le téléchargement démarre dans votre navigateur.'],
    ['DOWNLOAD GEÖFFNET','DOWNLOAD OPENED','TÉLÉCHARGEMENT OUVERT'],
    ['Bitte installiere die heruntergeladene Version.','Please install the downloaded version.','Installez la version téléchargée.'],
    ['Der automatische Neustart ist nur in der installierten App verfügbar.','Automatic restart is only available in the installed app.','Le redémarrage automatique est uniquement disponible dans l’application installée.'],
    ['Zu viele Weiterleitungen beim Update.','Too many redirects during the update.','Trop de redirections pendant la mise à jour.'],
    ['Ungültige Update-URL.','Invalid update URL.','URL de mise à jour invalide.'],
    ['Update-Quelle wurde aus Sicherheitsgründen abgelehnt.','The update source was rejected for security reasons.','La source de mise à jour a été refusée pour des raisons de sécurité.'],
    ['Update-Download fehlgeschlagen (HTTP','Update download failed (HTTP','Échec du téléchargement (HTTP'],
    ['Windows-Updater ist nur unter Windows verfügbar.','The Windows updater is only available on Windows.','Le programme de mise à jour Windows est uniquement disponible sous Windows.'],
    ['UPDATE','UPDATE','MISE À JOUR'],
    ['RUN THE CITY.','RUN THE CITY.','PARCOUREZ LA VILLE.'],
    ['COINS','COINS','PIÈCES'],
    ['GEMS','GEMS','GEMMES'],
    ['BEST SCORE','BEST SCORE','MEILLEUR SCORE'],
    ['RUNS GESPIELT','RUNS PLAYED','COURSES JOUÉES'],
    ['HINDERNISSE GEMIEDEN','OBSTACLES DODGED','OBSTACLES ÉVITÉS'],
    ['PRESTIGE','PRESTIGE','PRESTIGE'],
    ['LEVEL ROAD','LEVEL ROAD','PARCOURS DES NIVEAUX'],
    ['DAILY DROP','DAILY DROP','RÉCOMPENSE DU JOUR'],
    ['CHOOSE YOUR NEXT MOVE','CHOOSE YOUR NEXT MOVE','CHOISISSEZ VOTRE PROCHAIN MOUVEMENT'],
    ['NEON CITY · ENDLESS RUNNER','NEON CITY · ENDLESS RUNNER','NEON CITY · RUNNER SANS FIN'],
    ['SEASON 01 · NEON CITY','SEASON 01 · NEON CITY','SAISON 01 · NEON CITY'],
    ['OFFICIAL RELEASE FEED','OFFICIAL RELEASE FEED','FIL DES MISES À JOUR OFFICIELLES'],
    ['A new language selector is now available in Settings.','A new language selector is now available in Settings.','Un sélecteur de langue est désormais disponible dans les paramètres.'],
    ['English is the default language; German and French can be selected at any time.','English is the default language; German and French can be selected at any time.','L’anglais est la langue par défaut ; l’allemand et le français peuvent être choisis à tout moment.'],
    ['Your selected language is saved on this device and shared across the home screen, garage, gameplay and update dialogs.','Your selected language is saved on this device and shared across the home screen, garage, gameplay and update dialogs.','La langue choisie est enregistrée sur cet appareil et utilisée dans l’accueil, le garage, le jeu et les fenêtres de mise à jour.'],
    ['LANGUAGES & SETTINGS','LANGUAGES & SETTINGS','LANGUES ET PARAMÈTRES'],
    ['LANGUAGE','LANGUAGE','LANGUE'],
    ['Choose the language used throughout the game.','Choose the language used throughout the game.','Choisissez la langue utilisée dans tout le jeu.'],
    ['Your choice is saved automatically on this device.','Your choice is saved automatically on this device.','Votre choix est automatiquement enregistré sur cet appareil.'],
    ['CURRENT LANGUAGE','CURRENT LANGUAGE','LANGUE ACTUELLE'],
    ['Language updated successfully.','Language updated successfully.','Langue mise à jour.'],
    ['Back to main menu','Back to main menu','Retour au menu principal'],
    ['Back to game','Back to game','Retour au jeu'],
    ['English','English','English'],
    ['Deutsch','Deutsch','Deutsch'],
    ['Français','Français','Français']
  ];
  rows.push(...[
    ['GAME SETTINGS','Game settings','Spieleinstellungen'],
    ['Choose how you want to experience DON’T STOP. Your preferences are saved on this device.','Choose how you want to experience DON’T STOP. Your preferences are saved on this device.','Choisissez votre expérience de DON’T STOP. Vos préférences sont enregistrées sur cet appareil.'],
    ['Choose language','Choose language','Choisir la langue'],
    ['← BACK TO MAIN MENU','← BACK TO MAIN MENU','← RETOUR AU MENU PRINCIPAL'],
    ['▶ BACK TO GAME','▶ BACK TO GAME','▶ RETOUR AU JEU'],
    ['CURRENT LANGUAGE','CURRENT LANGUAGE','LANGUE ACTUELLE'],
    ['DON’T STOP · PLAYER PREFERENCES','DON’T STOP · PLAYER PREFERENCES','DON’T STOP · PRÉFÉRENCES DU JOUEUR'],
    ['RUNS PLAYED','RUNS PLAYED','COURSES JOUÉES'],
    ['BEST','BEST','RECORD'],
    ['SCORE','SCORE','SCORE'],
    ['DAILY CHALLENGE','DAILY CHALLENGE','DÉFI QUOTIDIEN'],
    ['HARDCORE','HARDCORE','HARDCORE'],
    ['RNG DROP','RNG DROP','BUTIN ALÉATOIRE'],
    ['STARTER DROP','STARTER DROP','BUTIN DE DÉPART'],
    ['RARE DROP','RARE DROP','BUTIN RARE'],
    ['EPIC DROP','EPIC DROP','BUTIN ÉPIQUE'],
    ['MYTHIC DROP','MYTHIC DROP','BUTIN MYTHIQUE'],
    ['WOODEN CHEST','WOODEN CHEST','COFFRE EN BOIS'],
    ['GOLDEN CHEST','GOLDEN CHEST','COFFRE EN OR'],
    ['DIAMOND CHEST','DIAMOND CHEST','COFFRE EN DIAMANT'],
    ['MYTHIC CHEST','MYTHIC CHEST','COFFRE MYTHIQUE'],
    ['SEASON LEVEL','SEASON LEVEL','NIVEAU DE SAISON'],
    ['XP','XP','XP'],
    ['COIN-MAGNET','COIN MAGNET','AIMANT À PIÈCES'],
    ['SLOW-MOTION','SLOW MOTION','RALENTI'],
    ['JUMP-BOOST','JUMP BOOST','BOOST DE SAUT'],
    ['FIRST STEPS','FIRST STEPS','PREMIERS PAS'],
    ['UNTOUCHABLE','UNTOUCHABLE','INTOUCHABLE'],
    ['SPEED DEMON','SPEED DEMON','DÉMON DE VITESSE'],
    ['PRESTIGE MASTER','PRESTIGE MASTER','MAÎTRE DU PRESTIGE'],
    ['THE IMPOSSIBLE','THE IMPOSSIBLE','L’IMPOSSIBLE'],
    ['NEON CITY','NEON CITY','VILLE NÉON'],
    ['LANGUAGES & SETTINGS','LANGUAGES & SETTINGS','LANGUES ET PARAMÈTRES'],
    ['DON’T STOP now supports English, German and French across the game.','DON’T STOP now supports English, German and French across the game.','DON’T STOP prend désormais en charge l’anglais, l’allemand et le français dans tout le jeu.'],
    ['English is now the default language for new players.','English is now the default language for new players.','L’anglais est désormais la langue par défaut pour les nouveaux joueurs.'],
    ['Open Settings from the home screen, game HUD or garage to choose English, Deutsch or Français.','Open Settings from the home screen, game HUD or garage to choose English, Deutsch or Français.','Ouvrez les paramètres depuis l’écran d’accueil, l’interface de jeu ou le garage pour choisir English, Deutsch ou Français.'],
    ['Your selection is saved on this device and stays active when you move between screens or restart the game.','Your selection is saved on this device and stays active when you move between screens or restart the game.','Votre choix est enregistré sur cet appareil et reste actif lorsque vous changez d’écran ou redémarrez le jeu.'],
    ['FULL GAME LOCALIZATION','FULL GAME LOCALIZATION','LOCALISATION COMPLÈTE DU JEU'],
    ['The home screen, game HUD, garage, chests, missions, rewards and update dialogs now follow your selected language.','The home screen, game HUD, garage, chests, missions, rewards and update dialogs now follow your selected language.','L’écran d’accueil, l’interface de jeu, le garage, les coffres, les missions, les récompenses et les fenêtres de mise à jour utilisent désormais la langue choisie.'],
    ['Gameplay feedback, lane warnings, hit messages, chest rolls and unlock animations are localized.','Gameplay feedback, lane warnings, hit messages, chest rolls and unlock animations are localized.','Les retours de jeu, alertes de voie, messages d’impact, tirages de coffres et animations de déblocage sont traduits.'],
    ['Level, upgrade, mission, achievement and admin testing labels are translated.','Level, upgrade, mission, achievement and admin testing labels are translated.','Les libellés des niveaux, améliorations, missions, succès et outils de test admin sont traduits.'],
    ['Number formatting follows the selected language.','Number formatting follows the selected language.','Le format des nombres suit la langue sélectionnée.'],
    ['SAVE DATA & COMPATIBILITY','SAVE DATA & COMPATIBILITY','SAUVEGARDES ET COMPATIBILITÉ'],
    ['Your existing game progress stays safe while the new language system is added.','Your existing game progress stays safe while the new language system is added.','Votre progression actuelle est préservée avec l’ajout du nouveau système de langues.'],
    ['Coins, gems, levels, runners, trails, upgrades and saved runs are not reset.','Coins, gems, levels, runners, trails, upgrades and saved runs are not reset.','Les pièces, gemmes, niveaux, coureurs, traînées, améliorations et courses sauvegardées ne sont pas réinitialisés.'],
    ['Language preference is stored separately from gameplay progress.','Language preference is stored separately from gameplay progress.','La préférence de langue est enregistrée séparément de la progression du jeu.'],
    ['Windows and Android builds include the same language settings.','Windows and Android builds include the same language settings.','Les versions Windows et Android incluent les mêmes paramètres de langue.'],
    ['English is now the default language throughout the game.','English is now the default language throughout the game.','L’anglais est désormais la langue par défaut dans tout le jeu.'],
    ['Choose English, German or French at any time in Settings.','Choose English, German or French at any time in Settings.','Choisissez l’anglais, l’allemand ou le français à tout moment dans les paramètres.'],
    ['Your language choice is saved on this device and used across the home screen, gameplay, garage and update screens.','Your language choice is saved on this device and used across the home screen, gameplay, garage and update screens.','Votre choix de langue est enregistré sur cet appareil et utilisé dans l’accueil, le jeu, le garage et les écrans de mise à jour.'],
    ['The selected language is saved on this device and shared across the home screen, garage, gameplay and update dialogs.','The selected language is saved on this device and shared across the home screen, garage, gameplay and update dialogs.','La langue sélectionnée est enregistrée sur cet appareil et utilisée dans l’accueil, le garage, le jeu et les fenêtres de mise à jour.'],
    ['Existing coins, gems, levels, runners, trails, upgrades and saved runs are preserved.','Existing coins, gems, levels, runners, trails, upgrades and saved runs are preserved.','Les pièces, gemmes, niveaux, coureurs, traînées, améliorations et courses sauvegardées sont conservés.'],
    ['Language preference is stored separately from gameplay progress.','Language preference is stored separately from gameplay progress.','La préférence de langue est enregistrée séparément de la progression du jeu.'],
    ['Windows and Android builds include the same language settings.','Windows and Android builds include the same language settings.','Les versions Windows et Android proposent les mêmes paramètres de langue.']
  ]);

  rows.push(
    ["Choose how you want to experience DON'T STOP. Your preferences are saved on this device.", "Choose how you want to experience DON'T STOP. Your preferences are saved on this device.", "Choisissez votre expérience de DON’T STOP. Vos préférences sont enregistrées sur cet appareil."],
    ["DON'T STOP · PLAYER PREFERENCES", "DON'T STOP · PLAYER PREFERENCES", "DON’T STOP · PRÉFÉRENCES DU JOUEUR"],
    ["GAME SETTINGS", "GAME SETTINGS", "PARAMÈTRES DU JEU"],
    ["CURRENT LANGUAGE", "CURRENT LANGUAGE", "LANGUE ACTUELLE"],
    ["Choose language", "Choose language", "Choisir la langue"],
    ["← BACK", "← BACK", "← RETOUR"],
    ["← BACK TO MAIN MENU", "← BACK TO MAIN MENU", "← RETOUR AU MENU PRINCIPAL"],
    ["▶ BACK TO GAME", "▶ BACK TO GAME", "▶ RETOUR AU JEU"],
    ["LEVEL", "LEVEL", "NIVEAU"],
    ["💥 DU WURDEST GETROFFEN", "💥 YOU WERE HIT", "💥 VOUS AVEZ ÉTÉ TOUCHÉ"]
  );

  rows.push(
    ['SPIELEINSTELLUNGEN', 'GAME SETTINGS', 'PARAMÈTRES DU JEU'],
    ['Wähle, wie du DON’T STOP erleben möchtest. Deine Einstellungen werden auf diesem Gerät gespeichert.', "Choose how you want to experience DON'T STOP. Your preferences are saved on this device.", 'Choisissez votre expérience de DON’T STOP. Vos préférences sont enregistrées sur cet appareil.'],
    ['DON’T STOP · SPIELER-EINSTELLUNGEN', "DON'T STOP · PLAYER PREFERENCES", 'DON’T STOP · PRÉFÉRENCES DU JOUEUR'],
    ['AKTUELLE SPRACHE', 'CURRENT LANGUAGE', 'LANGUE ACTUELLE'],
    ['Sprache auswählen', 'Choose language', 'Choisir la langue'],
    ['← ZURÜCK', '← BACK', '← RETOUR'],
    ['← ZURÜCK ZUM HAUPTMENÜ', '← BACK TO MAIN MENU', '← RETOUR AU MENU PRINCIPAL'],
    ['▶ ZURÜCK ZUM SPIEL', '▶ BACK TO GAME', '▶ RETOUR AU JEU'],
    ['Sprache auswählen, die im gesamten Spiel verwendet werden soll. Deine Auswahl wird automatisch auf diesem Gerät gespeichert.', 'Choose the language used throughout the game. Your choice is saved automatically on this device.', 'Choisissez la langue utilisée dans tout le jeu. Votre choix est automatiquement enregistré sur cet appareil.'],
    ['LEVEL', 'LEVEL', 'NIVEAU']
  );

  rows.push(
    ['SPRACHEN & EINSTELLUNGEN', 'LANGUAGES & SETTINGS', 'LANGUES ET PARAMÈTRES'],
    ['SPRACHE', 'LANGUAGE', 'LANGUE'],
    ['Deine Auswahl wird automatisch auf diesem Gerät gespeichert.', 'Your choice is saved automatically on this device.', 'Votre choix est automatiquement enregistré sur cet appareil.'],
    ['GARAGE & FORTSCHRITT', 'GARAGE & PROGRESSION', 'GARAGE & PROGRESSION']
  );

  rows.push(
    ['SCHNELL', 'FAST', 'RAPIDE'],
    ['HART', 'HARD', 'DIFFICILE'],
    ['EXTREM', 'EXTREME', 'EXTRÊME'],
    ['NERVEN', 'NERVE-RACKING', 'INTENSE'],
    ['RISKANT', 'RISKY', 'RISQUÉ'],
    ['MASTER', 'MASTER', 'MAÎTRE'],
    ['INSANE', 'INSANE', 'DÉMENT'],
    ['NIGHTMARE', 'NIGHTMARE', 'CAUCHEMAR'],
    ['OVERLOAD', 'OVERLOAD', 'SURCHARGE'],
    ['MERCILESS', 'MERCILESS', 'SANS PITIÉ'],
    ['GODLIKE', 'GODLIKE', 'DIVIN'],
    ['LEGEND', 'LEGEND', 'LÉGENDE'],
    ['ULTIMATE', 'ULTIMATE', 'ULTIME'],
    ['RICH', 'RICH', 'RICHE'],
    ['MILLIONAIRE', 'MILLIONAIRE', 'MILLIONNAIRE'],
    ['FREIGESCHALTET', 'UNLOCKED', 'DÉBLOQUÉ'],
    ['AKTIVE WELT', 'ACTIVE WORLD', 'MONDE ACTUEL'],
    ['DEIN MENÜ', 'YOUR MENU', 'VOTRE MENU']
  );

  rows.push(
    ['Englisch ist jetzt die Standardsprache im gesamten Spiel.', "English is now the default language throughout DON'T STOP.", "L’anglais est désormais la langue par défaut dans tout le jeu."],
    ['Wähle in den Einstellungen jederzeit Englisch, Deutsch oder Französisch.', 'Choose English, German or French at any time in Settings.', 'Choisissez l’anglais, l’allemand ou le français à tout moment dans les paramètres.'],
    ['Deine Sprachauswahl wird auf diesem Gerät gespeichert und auf Startbildschirm, im Spiel, in der Garage und in den Update-Fenstern verwendet.', 'Your language choice is saved on this device and used across the home screen, gameplay, garage and update screens.', 'Votre choix de langue est enregistré sur cet appareil et utilisé dans l’accueil, le jeu, le garage et les écrans de mise à jour.'],
    ['Die Zahlenformate richten sich jetzt nach der ausgewählten Sprache.', 'Number formatting now follows the selected language.', 'Le format des nombres suit désormais la langue sélectionnée.'],
    ['Vorhandene Coins, Gems, Level, Upgrades und gespeicherte Runs bleiben erhalten.', 'Existing coins, gems, levels, upgrades and saved runs are preserved.', 'Les pièces, gemmes, niveaux, améliorations et courses sauvegardées sont conservés.'],
    ['DON’T STOP unterstützt jetzt Englisch, Deutsch und Französisch im gesamten Spiel.', "DON'T STOP now supports English, German and French across the game.", 'DON’T STOP prend désormais en charge l’anglais, l’allemand et le français dans tout le jeu.'],
    ['Englisch ist für neue Spieler jetzt die Standardsprache.', 'English is now the default language for new players.', 'L’anglais est désormais la langue par défaut pour les nouveaux joueurs.'],
    ['Öffne die Einstellungen im Hauptmenü, in der Spielanzeige oder in der Garage, um Englisch, Deutsch oder Französisch auszuwählen.', 'Open Settings from the home screen, game HUD or garage to choose English, Deutsch or Français.', 'Ouvrez les paramètres depuis l’écran d’accueil, l’interface de jeu ou le garage pour choisir English, Deutsch ou Français.'],
    ['Deine Auswahl wird auf diesem Gerät gespeichert und bleibt beim Wechsel zwischen Spielbereichen und nach einem Neustart aktiv.', 'Your selection is saved on this device and stays active when you move between screens or restart the game.', 'Votre choix est enregistré sur cet appareil et reste actif lorsque vous changez d’écran ou redémarrez le jeu.'],
    ['VOLLSTÄNDIGE SPIELÜBERSETZUNG', 'FULL GAME LOCALIZATION', 'LOCALISATION COMPLÈTE DU JEU'],
    ['Startbildschirm, Spielanzeige, Garage, Truhen, Missionen, Belohnungen und Update-Fenster verwenden jetzt die ausgewählte Sprache.', 'The home screen, game HUD, garage, chests, missions, rewards and update dialogs now follow your selected language.', 'L’écran d’accueil, l’interface de jeu, le garage, les coffres, les missions, les récompenses et les fenêtres de mise à jour utilisent désormais la langue choisie.'],
    ['Spielmeldungen, Spurwarnungen, Trefferanzeigen, Truhen-Rolls und Freischaltungsanimationen sind übersetzt.', 'Gameplay feedback, lane warnings, hit messages, chest rolls and unlock animations are localized.', 'Les retours de jeu, alertes de voie, messages d’impact, tirages de coffres et animations de déblocage sont traduits.'],
    ['Beschriftungen für Level, Upgrades, Missionen, Erfolge und Admin-Testbereich sind übersetzt.', 'Level, upgrade, mission, achievement and admin testing labels are translated.', 'Les libellés des niveaux, améliorations, missions, succès et outils de test admin sont traduits.'],
    ['Zahlenformate richten sich nach der ausgewählten Sprache.', 'Number formatting follows the selected language.', 'Le format des nombres suit la langue sélectionnée.'],
    ['SPIELSTAND & KOMPATIBILITÄT', 'SAVE DATA & COMPATIBILITY', 'SAUVEGARDES ET COMPATIBILITÉ'],
    ['Dein bisheriger Spielfortschritt bleibt bei der Einführung des Sprachsystems erhalten.', 'Your existing game progress stays safe while the new language system is added.', 'Votre progression actuelle est préservée avec l’ajout du nouveau système de langues.'],
    ['Coins, Gems, Level, Runner, Trails, Upgrades und gespeicherte Runs werden nicht zurückgesetzt.', 'Coins, gems, levels, runners, trails, upgrades and saved runs are not reset.', 'Les pièces, gemmes, niveaux, coureurs, traînées, améliorations et courses sauvegardées ne sont pas réinitialisés.'],
    ['Die Spracheinstellung wird getrennt vom Spielfortschritt gespeichert.', 'Language preference is stored separately from gameplay progress.', 'La préférence de langue est enregistrée séparément de la progression du jeu.'],
    ['Windows- und Android-Version enthalten dieselben Spracheinstellungen.', 'Windows and Android builds include the same language settings.', 'Les versions Windows et Android proposent les mêmes paramètres de langue.']
  );

  // Coverage additions for home, game, profile, legal pages and Discord Activity.
  rows.push(...[["Weiche dem Verkehr aus, sammle Coins und entdecke neue Welten. Wie weit kommst du, ohne getroffen zu werden?","Dodge traffic, collect coins and explore new worlds. How far can you go without getting hit?","Évitez la circulation, ramassez des pièces et découvrez de nouveaux mondes. Jusqu’où irez-vous sans être touché ?"],["RUN STARTEN","START RUN","LANCER UNE PARTIE"],["DEIN AKTUELLES LEVEL","YOUR CURRENT LEVEL","VOTRE NIVEAU ACTUEL"],["DON’T STOP für Windows und Android. Weiche Hindernissen aus, sammle Coins und schalte neue Welten frei.","DON’T STOP for Windows and Android. Dodge obstacles, collect coins and unlock new worlds.","DON’T STOP pour Windows et Android. Évitez les obstacles, ramassez des pièces et débloquez de nouveaux mondes."],["DON’T STOP – Hindernissen ausweichen, Coins sammeln und neue Welten freischalten.","DON’T STOP – dodge obstacles, collect coins and unlock new worlds.","DON’T STOP – esquivez les obstacles, ramassez des pièces et débloquez de nouveaux mondes."],["DEIN SPIELSTAND","YOUR SAVE","VOTRE SAUVEGARDE"],["SPIELSTAND","SAVE DATA","SAUVEGARDE"],["COIN-HUNTER","MÜNZJÄGER","CHASSEUR DE PIÈCES"],["HIGH SCORE","HIGH SCORE","RECORD"],["VOID RUNNER","VOID-RUNNER","COUREUR DU VIDE"],["Coins gutgeschrieben.","coins added.","pièces ajoutées."],["Daily Reward heute bereits abgeholt.","Daily reward already claimed today.","Récompense quotidienne déjà récupérée aujourd’hui."],["Besitzt","Owned","Possédé"],["Aktiv","Active","Actif"],["SPIELERPROFIL","PLAYER PROFILE","PROFIL DU JOUEUR"],["Dein Spielerprofil ist auf diesem Gerät angemeldet.","Your player profile is signed in on this device.","Votre profil de joueur est connecté sur cet appareil."],["NEUES PROFIL","NEW PROFILE","NOUVEAU PROFIL"],["Erstelle dein Spielerprofil auf diesem Gerät.","Create your player profile on this device.","Créez votre profil de joueur sur cet appareil."],["Melde dich mit deinem Spielerprofil an.","Sign in with your player profile.","Connectez-vous avec votre profil de joueur."],["Der Spielername muss 3–20 Zeichen lang sein.","Your player name must be 3–20 characters long.","Votre nom de joueur doit contenir entre 3 et 20 caractères."],["Das Passwort muss mindestens 6 Zeichen haben.","Your password must be at least 6 characters long.","Votre mot de passe doit contenir au moins 6 caractères."],["Dieser Spielername ist bereits vergeben.","This player name is already taken.","Ce nom de joueur est déjà utilisé."],["Die Passwörter stimmen nicht überein.","The passwords do not match.","Les mots de passe ne correspondent pas."],["Das Konto konnte nicht gespeichert werden.","The account could not be saved.","Le compte n’a pas pu être enregistré."],["Spielername oder Passwort ist falsch.","Player name or password is incorrect.","Le nom de joueur ou le mot de passe est incorrect."],["Anmeldung konnte nicht gespeichert werden.","Sign-in could not be saved.","La connexion n’a pas pu être enregistrée."],["Die Anmeldung funktioniert aktuell gerätegebunden. Für echte Konten auf mehreren Geräten braucht DON’T STOP später einen Backend-Dienst.","Sign-in is currently device-specific. True accounts across multiple devices will require a DON’T STOP backend service in the future.","La connexion est actuellement liée à l’appareil. De vrais comptes utilisables sur plusieurs appareils nécessiteront un service backend DON’T STOP."],["Anmelden","Sign in","Se connecter"],["Registrieren","Register","S’inscrire"],["Abmelden","Sign out","Se déconnecter"],["Spielername","Player name","Nom du joueur"],["Passwort","Password","Mot de passe"],["Ausgewogener Runner.","Balanced runner.","Coureur équilibré."],["Sichtbares Schutz-Equipment.","Visible protective gear.","Équipement de protection visible."],["Kaufe mit Coins bessere Ausrüstung. Jede Stufe verändert das Aussehen deines Runners.","Buy better gear with coins. Each tier changes the look of your runner.","Achetez de meilleurs équipements avec des pièces. Chaque niveau change l’apparence de votre coureur."],["Discord Activity wird gestartet…","Starting Discord Activity…","Démarrage de l’activité Discord…"],["Verbunden. DON’T STOP wird geladen…","Connected. Loading DON’T STOP…","Connecté. Chargement de DON’T STOP…"],["Discord konnte die Activity nicht starten. Prüfe URL-Mapping, Activity-Freigabe und rpc.activities.write.","Discord could not start the Activity. Check URL mapping, Activity access and rpc.activities.write.","Discord n’a pas pu démarrer l’activité. Vérifiez le mappage d’URL, l’accès à l’activité et rpc.activities.write."],["DISCORD ACTIVITY WIRD GELADEN…","LOADING DISCORD ACTIVITY…","CHARGEMENT DE L’ACTIVITÉ DISCORD…"],["DISCORD ACTIVITY BEREIT","DISCORD ACTIVITY READY","ACTIVITÉ DISCORD PRÊTE"],["DISCORD ACTIVITY NICHT VERBUNDEN","DISCORD ACTIVITY NOT CONNECTED","ACTIVITÉ DISCORD NON CONNECTÉE"],["Die Discord Activity konnte den Embedded App SDK-Handshake nicht abschließen. Das normale DON’T STOP-Spiel bleibt verfügbar.","The Discord Activity could not complete the Embedded App SDK handshake. The regular DON’T STOP game is still available.","L’activité Discord n’a pas pu terminer la négociation avec l’Embedded App SDK. Le jeu DON’T STOP normal reste disponible."],["SPIEL ÖFFNEN","OPEN GAME","OUVRIR LE JEU"],["DON’T STOP – Nutzungsbedingungen","DON’T STOP – Terms of Service","DON’T STOP – Conditions d’utilisation"],["Stand: 30. August 2026","Last updated: August 30, 2026","Dernière mise à jour : 30 août 2026"],["Diese Nutzungsbedingungen gelten für die Nutzung von DON’T STOP, sofern keine abweichenden Bedingungen ausdrücklich angegeben sind.","These terms apply to the use of DON’T STOP unless different conditions are expressly stated.","Les présentes conditions s’appliquent à l’utilisation de DON’T STOP, sauf indication expresse de conditions différentes."],["1. Nutzung","1. Use","1. Utilisation"],["DON’T STOP ist ein Spiel von stikerpo. Du darfst das Spiel bestimmungsgemäß nutzen. Unzulässige oder missbräuchliche Nutzung ist nicht gestattet.","DON’T STOP is a game by stikerpo. You may use the game as intended. Unauthorized or abusive use is not permitted.","DON’T STOP est un jeu créé par stikerpo. Vous pouvez utiliser le jeu conformément à sa destination. Toute utilisation non autorisée ou abusive est interdite."],["2. Spielstände und Inhalte","2. Saves and content","2. Sauvegardes et contenu"],["Spielstände und Spielfortschritte können lokal auf deinem Gerät gespeichert werden. Das Spiel kann sich weiterentwickeln; Funktionen, Level, Inhalte und technische Anforderungen können geändert werden.","Save data and game progress may be stored locally on your device. The game may evolve; features, levels, content and technical requirements may change.","Les sauvegardes et la progression peuvent être stockées localement sur votre appareil. Le jeu peut évoluer ; ses fonctionnalités, niveaux, contenus et exigences techniques peuvent changer."],["3. Downloads und Updates","3. Downloads and updates","3. Téléchargements et mises à jour"],["DON’T STOP kann über die offizielle Website sowie veröffentlichte Installationsdateien bereitgestellt werden. Für eine sichere und funktionierende Nutzung sollte jeweils die aktuelle offizielle Version verwendet werden.","DON’T STOP may be provided through the official website and published installation files. For safe and proper use, always use the latest official version.","DON’T STOP peut être proposé sur le site officiel ainsi que par des fichiers d’installation publiés. Pour une utilisation sûre et correcte, utilisez toujours la dernière version officielle."],["4. Verfügbarkeit","4. Availability","4. Disponibilité"],["Es wird keine bestimmte dauerhafte Verfügbarkeit oder Fehlerfreiheit garantiert. Bei technischen Problemen können Funktionen vorübergehend eingeschränkt sein.","No guarantee is made of continuous availability or error-free operation. Features may be temporarily limited due to technical issues.","Aucune disponibilité permanente ni absence d’erreurs n’est garantie. En cas de problème technique, certaines fonctionnalités peuvent être temporairement limitées."],["5. Rechte an Inhalten","5. Content rights","5. Droits sur le contenu"],["Alle von stikerpo erstellten Spielbestandteile, Logos, Grafiken, Namen und sonstigen Inhalte bleiben, soweit gesetzlich zulässig, Eigentum ihrer jeweiligen Rechteinhaber.","All game components, logos, graphics, names and other content created by stikerpo remain the property of their respective rights holders to the extent permitted by law.","Tous les éléments de jeu, logos, graphismes, noms et autres contenus créés par stikerpo restent, dans la mesure permise par la loi, la propriété de leurs titulaires respectifs."],["6. Änderungen","6. Changes","6. Modifications"],["Diese Bedingungen können bei technischen oder rechtlichen Änderungen angepasst werden. Maßgeblich ist die jeweils auf dieser Seite veröffentlichte Fassung.","These terms may be adjusted when technical or legal changes occur. The version published on this page is authoritative.","Ces conditions peuvent être adaptées en cas de changements techniques ou juridiques. La version publiée sur cette page fait foi."],["7. Kontakt","7. Contact","7. Contact"],["Für Fragen zu DON’T STOP kannst du die auf der offiziellen DON’T STOP-Seite angegebenen Kontaktmöglichkeiten verwenden.","For questions about DON’T STOP, use the contact options listed on the official DON’T STOP website.","Pour toute question concernant DON’T STOP, utilisez les moyens de contact indiqués sur le site officiel de DON’T STOP."],["← Zur DON’T STOP Website","← Back to the DON’T STOP website","← Retour au site DON’T STOP"],["Datenschutzerklärung →","Privacy Policy →","Politique de confidentialité →"],["DON’T STOP – Datenschutzerklärung","DON’T STOP – Privacy Policy","DON’T STOP – Politique de confidentialité"],["Diese Datenschutzerklärung beschreibt den Umgang mit Informationen bei der Nutzung von DON’T STOP und der offiziellen Website.","This privacy policy describes how information is handled when using DON’T STOP and the official website.","Cette politique de confidentialité décrit le traitement des informations lors de l’utilisation de DON’T STOP et du site officiel."],["1. Verantwortlicher","1. Data controller","1. Responsable du traitement"],["DON’T STOP wird von stikerpo entwickelt und bereitgestellt.","DON’T STOP is developed and provided by stikerpo.","DON’T STOP est développé et fourni par stikerpo."],["2. Welche Daten DON’T STOP verarbeitet","2. Data processed by DON’T STOP","2. Données traitées par DON’T STOP"],["Der Spielstand, zum Beispiel Coins, Level, Bestwerte und Einstellungen, kann lokal auf deinem Gerät gespeichert werden. Diese lokalen Spieldaten werden für den Spielfortschritt verwendet.","Game data such as coins, levels, high scores and settings may be stored locally on your device. This local game data is used to track your progress.","Les données du jeu, comme les pièces, niveaux, meilleurs scores et paramètres, peuvent être stockées localement sur votre appareil. Ces données locales servent à suivre votre progression."],["3. Keine unnötige Datensammlung","3. No unnecessary data collection","3. Pas de collecte inutile de données"],["DON’T STOP ist grundsätzlich so aufgebaut, dass für den normalen Offline-Spielbetrieb keine unnötigen personenbezogenen Daten erhoben werden.","DON’T STOP is generally designed so that no unnecessary personal data is collected during normal offline gameplay.","DON’T STOP est conçu de manière à ne pas collecter de données personnelles inutiles lors d’une utilisation hors ligne normale."],["4. Website und Downloads","4. Website and downloads","4. Site web et téléchargements"],["Beim Aufrufen der Website und beim Herunterladen von Dateien können durch den verwendeten Hosting- oder Download-Dienst technische Verbindungsdaten verarbeitet werden. Diese Verarbeitung erfolgt durch den jeweiligen Dienst nach dessen eigenen Datenschutzbestimmungen.","When visiting the website or downloading files, technical connection data may be processed by the hosting or download service used. Each service handles this data under its own privacy policy.","Lors de la visite du site ou du téléchargement de fichiers, des données techniques de connexion peuvent être traitées par le service d’hébergement ou de téléchargement utilisé. Chaque service traite ces données conformément à sa propre politique de confidentialité."],["5. Discord Rich Presence","5. Discord Rich Presence","5. Présence enrichie Discord"],["Wenn die Discord-Rich-Presence-Funktion aktiviert und technisch eingerichtet ist, kann DON’T STOP deine aktuelle Spielaktivität an Discord übermitteln. Discord verarbeitet diese Informationen nach seiner eigenen Datenschutzerklärung.","If Discord Rich Presence is enabled and technically configured, DON’T STOP may send your current game activity to Discord. Discord processes this information under its own privacy policy.","Si la présence enrichie Discord est activée et configurée, DON’T STOP peut transmettre votre activité de jeu actuelle à Discord. Discord traite ces informations conformément à sa propre politique de confidentialité."],["Discord-Datenschutzerklärung:","Discord Privacy Policy:","Politique de confidentialité de Discord :"],["6. Deine Rechte","6. Your rights","6. Vos droits"],["Im Rahmen der geltenden Datenschutzgesetze können dir Rechte auf Auskunft, Berichtigung, Löschung oder Einschränkung der Verarbeitung zustehen.","Under applicable data protection laws, you may have rights to access, correct, erase or restrict the processing of your data.","En vertu des lois applicables sur la protection des données, vous pouvez disposer de droits d’accès, de rectification, d’effacement ou de limitation du traitement de vos données."],["7. Änderungen","7. Changes","7. Modifications"],["Diese Datenschutzerklärung kann aktualisiert werden, wenn sich das Spiel, technische Dienste oder rechtliche Anforderungen ändern.","This privacy policy may be updated when the game, technical services or legal requirements change.","Cette politique de confidentialité peut être mise à jour si le jeu, les services techniques ou les exigences légales changent."],["8. Kontakt","8. Contact","8. Contact"],["Für Fragen zum Datenschutz kannst du die auf der offiziellen DON’T STOP-Seite angegebenen Kontaktmöglichkeiten verwenden.","For privacy questions, use the contact options listed on the official DON’T STOP website.","Pour toute question relative à la confidentialité, utilisez les moyens de contact indiqués sur le site officiel de DON’T STOP."],["Nutzungsbedingungen →","Terms of Service →","Conditions d’utilisation →"]]);

  rows.push(...[["SPIEL PAUSIEREN","PAUSE GAME","METTRE LE JEU EN PAUSE"],["TAGESAUFTRAG","DAILY CONTRACT","CONTRAT DU JOUR"],["BELOHNUNG HEUTE BEREITS ERHALTEN","REWARD ALREADY CLAIMED TODAY","RÉCOMPENSE DÉJÀ RÉCUPÉRÉE AUJOURD’HUI"],["ZIEL ERREICHT! RUN BEENDEN, UM DIE BELOHNUNG ZU SICHERN.","GOAL REACHED! FINISH THE RUN TO SECURE YOUR REWARD.","OBJECTIF ATTEINT ! TERMINEZ LA COURSE POUR OBTENIR LA RÉCOMPENSE."],["ERREICHE DAS TAGESZIEL, UM COINS ZU VERDIENEN.","COMPLETE TODAY’S GOAL TO EARN COINS.","ATTEIGNEZ L’OBJECTIF DU JOUR POUR GAGNER DES PIÈCES."],["TAGESAUFTRAG ERFÜLLT","DAILY CONTRACT COMPLETED","CONTRAT DU JOUR TERMINÉ"],["Coins gesichert","coins secured","pièces obtenues"],["ÜBERLEBE 45 SEKUNDEN","SURVIVE 45 SECONDS","SURVIVEZ 45 SECONDES"],["Bleibe 45 Sekunden am Stück im Run.","Stay alive for 45 seconds in one run.","Survivez 45 secondes au cours d’une seule course."],["AUSWEICH-PROFI","DODGE EXPERT","EXPERT DE L’ESQUIVE"],["Weiche in einem Run 24 Hindernissen aus.","Dodge 24 obstacles in one run.","Esquivez 24 obstacles en une seule course."],["COIN-STURM","COIN RUSH","RUÉE AUX PIÈCES"],["Sammle in einem Run 18 Coins.","Collect 18 coins in one run.","Ramassez 18 pièces en une seule course."],["SCORE-HUNTER","SCORE HUNTER","CHASSEUR DE SCORE"],["Erreiche in einem Run 4.500 Punkte.","Reach 4,500 points in one run.","Atteignez 4 500 points en une seule course."],["COMBO-MASTER","COMBO MASTER","MAÎTRE DU COMBO"],["Erreiche eine Combo von 12 Ausweichmanövern.","Reach a combo of 12 consecutive dodges.","Atteignez un combo de 12 esquives consécutives."],["ENDLESS","ENDLESS","ENDLESS"],["Überlebe 75 Sekunden in einem Run.","Survive for 75 seconds in one run.","Survivez 75 secondes en une seule course."]]);

  rows.push(...[["☀️ KLAR","☀️ CLEAR","☀️ DÉGAGÉ"],["🌙 NACHT","🌙 NIGHT","🌙 NUIT"],["🌧️ REGEN","🌧️ RAIN","🌧️ PLUIE"],["❄️ SCHNEE","❄️ SNOW","❄️ NEIGE"],["🌫️ NEBEL","🌫️ FOG","🌫️ BROUILLARD"],["⚡ GEWITTER","⚡ STORM","⚡ ORAGE"],["🌇 SONNENUNTERGANG","🌇 SUNSET","🌇 COUCHER DE SOLEIL"],["⚡ PERFEKTES AUSWEICHEN! +3","⚡ PERFECT DODGE! +3","⚡ ESQUIVE PARFAITE ! +3"]]);

  rows.push(...[["TAGESAUFTRAG ANSEHEN ↗","VIEW DAILY CONTRACT ↗","VOIR LE CONTRAT DU JOUR ↗"],["BELOHNUNG","REWARD","RÉCOMPENSE"]]);

  // Complete coverage for recent gameplay, progression, accounts, admin and update UI.
  rows.push(...[["Spiel pausieren","Pause game","Mettre le jeu en pause"],["Spielarena","Game arena","Arène de jeu"],["Einstellungen","Settings","Paramètres"],["Admin","Admin","Administration"],["Score:","Score:","Score :"],["BESTWERT","BEST","RECORD"],["COMBO","COMBO","COMBO"],["CLOUD-SPEICHER","CLOUD-SAVE","SAUVEGARDE CLOUD"],["CLOUD-SPEICHER","CLOUD-SAVE","SAUVEGARDE CLOUD"],["Punkte:","Score:","Score :"],["KOMBO","COMBO","COMBO"],["🔥 DONT STOP • ULTIMATE PROGRESSION","🔥 DONT STOP • ULTIMATE PROGRESSION","🔥 DONT STOP • PROGRESSION ULTIME"],["Grinden · freischalten · sammeln · prestigen · Endgame knacken","Grind · unlock · collect · prestige · conquer the endgame","Farmer · débloquer · collectionner · faire du prestige · conquérir le contenu de fin de jeu"],["Profil","Profile","Profil"],["Spieler","Player","Joueur"],["Streak","Streak","Série"],["Tage","Days","Jours"],["Heute","Today","Aujourd’hui"],["Tagesbelohnung","Daily Reward","Récompense quotidienne"],["HEUTE ERLEDIGT ✓","DONE TODAY ✓","TERMINÉ AUJOURD’HUI ✓"],["REWARD ABHOLEN","CLAIM REWARD","RÉCUPÉRER LA RÉCOMPENSE"],["WELTEN","WORLDS","MONDES"],["Ab Level","From level","À partir du niveau"],["UPGRADES","UPGRADES","AMÉLIORATIONS"],["Lv","Lv","Niv."],["LOOT CHESTS","LOOT CHESTS","COFFRES À BUTIN"],["ÖFFNEN","OPEN","OUVRIR"],["CHARAKTERE","CHARACTERS","PERSONNAGES"],["Besitzt","Owned","Possédé"],["AUSRÜSTEN","EQUIP","ÉQUIPER"],["SPUREN","TRAILS","TRAÎNÉES"],["MISSIONEN","MISSIONS","MISSIONS"],["Belohnung","Reward","Récompense"],["EINGELÖST","CLAIMED","RÉCUPÉRÉ"],["ABHOLEN","CLAIM","RÉCUPÉRER"],["IN BEARBEITUNG","IN PROGRESS","EN COURS"],["Jeden Tag neue harte Vorgabe. 1 Versuch.","A tough new objective every day. One attempt.","Un nouvel objectif difficile chaque jour. Une seule tentative."],["Bestwert","Best Score","Meilleur score"],["CHALLENGE STARTEN","START CHALLENGE","LANCER LE DÉFI"],["HARDCORE-MODUS","HARDCORE","MODE EXTRÊME"],["Keine Upgrades · maximaler Schwierigkeitsgrad.","No upgrades · maximum difficulty.","Aucune amélioration · difficulté maximale."],["AKTUELLE SAISON","LIVE SEASON","SAISON EN COURS"],["Saison-XP","Season XP","XP de saison"],["Exklusive Rewards und Ziele.","Exclusive rewards and goals.","Récompenses et objectifs exclusifs."],["Belohnung 1","Reward 1","Récompense 1"],["Belohnung 2","Reward 2","Récompense 2"],["ACHIEVEMENTS","ACHIEVEMENTS","SUCCÈS"],["Level 20 erreichen, neu starten und dauerhafte Gems/Multiplikator-Vorteile aufbauen.","Reach level 20, restart and build permanent gem and multiplier bonuses.","Atteignez le niveau 20, recommencez et obtenez des bonus permanents de gemmes et de multiplicateur."],["Upgrade ist MAX.","Upgrade is at MAX.","Amélioration au niveau MAX."],["Mission bereits eingelöst.","Mission already claimed.","Mission déjà récupérée."],["Mission noch nicht abgeschlossen.","Mission is not complete yet.","La mission n’est pas encore terminée."],["Erreiche zuerst Level 20.","Reach level 20 first.","Atteignez d’abord le niveau 20."],["Daily Reward heute bereits abgeholt.","Daily reward already claimed today.","Récompense quotidienne déjà récupérée aujourd’hui."],["STARTER","STARTER","DÉBUTANT"],["SPEEDSTER","SPEEDSTER","BOLIDE"],["COLLECTOR","COLLECTOR","COLLECTIONNEUR"],["NINJA","NINJA","NINJA"],["ROBOT","ROBOT","ROBOT"],["VOID RUNNER","VOID RUNNER","COUREUR DU VIDE"],["CITY","CITY","VILLE"],["NIGHT CITY","NIGHT CITY","VILLE NOCTURNE"],["DESERT","DESERT","DÉSERT"],["SNOW","SNOW","NEIGE"],["CYBER","CYBER","CYBER"],["VOLCANO","VOLCANO","VOLCAN"],["CONTROL THE GAME.","CONTROL THE GAME.","PRENEZ LE CONTRÔLE DU JEU."],["Verwalte globale Events, Coins, Gems und Ankündigungen. Änderungen werden zentral gespeichert und gelten für alle angemeldeten Spieler auf Website, Windows und Android.","Manage global events, coins, gems and announcements. Changes are saved centrally and apply to every signed-in player on the website, Windows and Android.","Gérez les événements mondiaux, les pièces, les gemmes et les annonces. Les modifications sont enregistrées de façon centralisée et s’appliquent à tous les joueurs connectés sur le site, Windows et Android."],["ADMIN ACCESS","ADMIN ACCESS","ACCÈS ADMIN"],["Dein Admin-Code wird auf dem Server geprüft. Der Code selbst wird nicht in der App oder im Website-Code gespeichert.","Your admin code is verified on the server. The code itself is not stored in the app or website source code.","Votre code administrateur est vérifié sur le serveur. Le code lui-même n’est pas stocké dans l’application ni dans le code du site."],["GEHEIMER ADMIN-CODE","SECRET ADMIN CODE","CODE ADMINISTRATEUR SECRET"],["ADMIN CODE","ADMIN CODE","CODE ADMIN"],["ADMIN-BEREICH ÖFFNEN","OPEN ADMIN PANEL","OUVRIR LE PANNEAU ADMIN"],["SPIELERKONTEN","PLAYER ACCOUNTS","COMPTES JOUEURS"],["AKTIVE SPIELER*","ACTIVE PLAYERS*","JOUEURS ACTIFS*"],["GESAMTE COINS","TOTAL COINS","TOTAL DES PIÈCES"],["GESAMTE GEMS","TOTAL GEMS","TOTAL DES GEMMES"],["GLOBALE BELOHNUNG","GLOBAL REWARD","RÉCOMPENSE GLOBALE"],["ALLE SPIELER","ALL PLAYERS","TOUS LES JOUEURS"],["Gutschrift an alle angelegten DON'T STOP-Spielerkonten. Die Transaktion wird zentral protokolliert.","Credit all existing DON'T STOP player accounts. The transaction is logged centrally.","Créditez tous les comptes joueurs DON'T STOP existants. La transaction est enregistrée de manière centralisée."],["WÄHRUNG","CURRENCY","DEVISE"],["BETRAG PRO SPIELER","AMOUNT PER PLAYER","MONTANT PAR JOUEUR"],["AN ALLE VERGEBEN","GRANT TO EVERYONE","DISTRIBUER À TOUS"],["GLOBALES EVENT","GLOBAL EVENT","ÉVÉNEMENT GLOBAL"],["LIVE","LIVE","EN DIRECT"],["Starte ein zeitlich begrenztes Event. Aktive Multiplikatoren gelten automatisch auf allen Plattformen.","Start a time-limited event. Active multipliers apply automatically on every platform.","Lancez un événement à durée limitée. Les multiplicateurs actifs s’appliquent automatiquement sur toutes les plateformes."],["EVENT-NAME","EVENT NAME","NOM DE L’ÉVÉNEMENT"],["EVENT-TYP","EVENT TYPE","TYPE D’ÉVÉNEMENT"],["MULTIPLIKATOR","MULTIPLIER","MULTIPLICATEUR"],["DAUER IN STUNDEN","DURATION IN HOURS","DURÉE EN HEURES"],["START","START","DÉBUT"],["Sofort nach Speichern","Immediately after saving","Dès l’enregistrement"],["EVENT STARTEN","START EVENT","LANCER L’ÉVÉNEMENT"],["AKTIVE EVENTS","ACTIVE EVENTS","ÉVÉNEMENTS ACTIFS"],["AKTUALISIEREN","REFRESH","ACTUALISER"],["ANKÜNDIGUNG","ANNOUNCEMENT","ANNONCE"],["WEBSITE + SPIEL","WEBSITE + GAME","SITE WEB + JEU"],["Veröffentliche eine Nachricht, die auf dem Hauptmenü und im Spiel sichtbar wird.","Publish a message that appears in the main menu and during gameplay.","Publiez un message visible dans le menu principal et pendant le jeu."],["TITEL","TITLE","TITRE"],["z. B. DOUBLE COINS AKTIV","e.g. DOUBLE COINS ACTIVE","ex. DOUBLE COINS ACTIVÉ"],["NACHRICHT","MESSAGE","MESSAGE"],["Deine Nachricht an alle Spieler ...","Your message to all players ...","Votre message à tous les joueurs..."],["ANZEIGE AKTIVIEREN","ENABLE DISPLAY","ACTIVER L’AFFICHAGE"],["ANKÜNDIGUNG SPEICHERN","SAVE ANNOUNCEMENT","ENREGISTRER L’ANNONCE"],["WEBSITE & APP BEARBEITEN","EDIT WEBSITE & APP","MODIFIER LE SITE ET L’APPLICATION"],["GLOBALER INHALT","GLOBAL CONTENT","CONTENU GLOBAL"],["Ändere die Überschrift und Beschreibung auf der Startseite. Die Änderung erscheint auf der Website und in der App.","Change the home-page heading and description. The update appears on the website and in the app.","Modifiez le titre et la description de la page d’accueil. La modification apparaîtra sur le site web et dans l’application."],["APP-ÜBERSCHRIFT","APP HEADLINE","TITRE DE L’APPLICATION"],["WEBSITE-ÜBERSCHRIFT","WEBSITE HEADLINE","TITRE DU SITE WEB"],["APP-BESCHREIBUNG","APP DESCRIPTION","DESCRIPTION DE L’APPLICATION"],["WEBSITE-BESCHREIBUNG","WEBSITE DESCRIPTION","DESCRIPTION DU SITE WEB"],["STARTSEITEN-TEXTE SPEICHERN","SAVE HOME-PAGE TEXT","ENREGISTRER LE TEXTE DE LA PAGE D’ACCUEIL"],["SPIELER VERWALTEN","MANAGE PLAYERS","GÉRER LES JOUEURS"],["KONTEN","ACCOUNTS","COMPTES"],["Suche nach einem registrierten Spielernamen und gib einzelnen Spielern Coins oder Gems.","Search for a registered player name and grant coins or gems to individual players.","Recherchez un nom de joueur enregistré et attribuez des pièces ou des gemmes à des joueurs individuels."],["SPIELERNAME","PLAYER NAME","NOM DU JOUEUR"],["Spieler suchen ...","Search players ...","Rechercher des joueurs..."],["SPIELER SUCHEN","SEARCH PLAYERS","RECHERCHER DES JOUEURS"],["*Aktive Spieler = zuletzt innerhalb der letzten 10 Minuten gespeicherter Spielstatus. Änderungen werden direkt zentral gespeichert.","*Active players = players whose game state was last saved within the past 10 minutes. Changes are saved centrally immediately.","*Joueurs actifs = joueurs dont l’état de jeu a été enregistré au cours des 10 dernières minutes. Les modifications sont immédiatement enregistrées de façon centralisée."],["← HAUPTMENÜ","← MAIN MENU","← MENU PRINCIPAL"],["▶ SPIEL","▶ PLAY","▶ JOUER"],["ABMELDEN","SIGN OUT","SE DÉCONNECTER"],["Admin-Sitzung abgelaufen. Bitte melde dich erneut an.","Admin session expired. Please sign in again.","La session administrateur a expiré. Veuillez vous reconnecter."],["Backend-Anfrage fehlgeschlagen.","Backend request failed.","Échec de la requête au serveur."],["Noch keine aktiven Events.","No active events yet.","Aucun événement actif pour le moment."],["Endet:","Ends:","Se termine :"],["BEENDEN","END","TERMINER"],["Dieses globale Event wirklich beenden?","Are you sure you want to end this global event?","Voulez-vous vraiment terminer cet événement global ?"],["Keine Spieler gefunden.","No players found.","Aucun joueur trouvé."],["Level","Level","niveau"],["+ COINS","+ COINS","+ PIÈCES"],["Wie viele Coins bekommt","How many coins should","Combien de pièces faut-il attribuer à"],["Coins an","coins to","pièces à"],["vergeben.","granted.","attribuées."],["Prüfe Admin-Code ...","Checking admin code ...","Vérification du code administrateur..."],["Bitte einen Betrag von 1 bis 1.000.000 eingeben.","Enter an amount between 1 and 1,000,000.","Saisissez un montant entre 1 et 1 000 000."],["registrierten Spieler vergeben?","registered players?","joueurs enregistrés ?"],["Spieler haben jeweils","players each received","joueurs ont chacun reçu"],["erhalten.","received.","reçu."],["Die Dauer muss zwischen 1 und 168 Stunden liegen.","Duration must be between 1 and 168 hours.","La durée doit être comprise entre 1 et 168 heures."],["wurde gestartet.","has started.","a été lancé."],["Ankündigung wurde global gespeichert.","Announcement saved globally.","L’annonce a été enregistrée globalement."],["Startseiten-Texte wurden global gespeichert.","Home-page text saved globally.","Le texte de la page d’accueil a été enregistré globalement."],["Spieler gefunden.","players found.","joueurs trouvés."],["SPIELERKONTO","PLAYER ACCOUNT","COMPTE JOUEUR"],["Hallo,","Hello,","Bonjour,"],["Dein Konto ist mit dem DON’T STOP Backend verbunden.","Your account is connected to the DON’T STOP backend.","Votre compte est connecté au serveur DON’T STOP."],["ONLINE","ONLINE","EN LIGNE"],["Spieler-ID:","Player ID:","ID du joueur :"],["SPIELSTAND SYNCHRONISIEREN","SYNC SAVE DATA","SYNCHRONISER LA SAUVEGARDE"],["Cloud-Spielstand wurde aktualisiert.","Cloud save updated.","Sauvegarde cloud mise à jour."],["GLOBAL PLAYER ACCOUNT","GLOBAL PLAYER ACCOUNT","COMPTE JOUEUR GLOBAL"],["Konto erstellen","Create account","Créer un compte"],["Spieler anmelden","Player sign in","Connexion du joueur"],["GAST","GUEST","INVITÉ"],["Dein Spielername","Your player name","Votre nom de joueur"],["PASSWORT","PASSWORD","MOT DE PASSE"],["Mindestens 8 Zeichen","At least 8 characters","Au moins 8 caractères"],["PASSWORT WIEDERHOLEN","CONFIRM PASSWORD","CONFIRMER LE MOT DE PASSE"],["Passwort wiederholen","Confirm password","Confirmer le mot de passe"],["KONTO ERSTELLEN","CREATE ACCOUNT","CRÉER UN COMPTE"],["ANMELDEN","SIGN IN","SE CONNECTER"],["Ich habe schon ein Konto","I already have an account","J’ai déjà un compte"],["Noch kein Konto? Jetzt registrieren","No account yet? Register now","Pas encore de compte ? Inscrivez-vous"],["Wichtig: Bewahre Spielername und Passwort gut auf. Es ist kein E-Mail-Postfach für Passwort-Resets hinterlegt.","Important: Keep your player name and password safe. No email address is on file for password resets.","Important : conservez votre nom de joueur et votre mot de passe en lieu sûr. Aucune adresse e-mail n’est enregistrée pour réinitialiser le mot de passe."],["Die Passwörter stimmen nicht überein.","The passwords do not match.","Les mots de passe ne correspondent pas."],["Verbindung zum globalen Konto wird hergestellt ...","Connecting to global account ...","Connexion au compte global..."],["Konto verbunden. Dein Spielstand ist bereit.","Account connected. Your save is ready.","Compte connecté. Votre sauvegarde est prête."],["Anmeldung fehlgeschlagen.","Sign-in failed.","Échec de la connexion."],["Bitte melde dich mit deinem Spielerprofil an.","Please sign in with your player profile.","Veuillez vous connecter à votre profil de joueur."],["ANKÜNDIGUNG","ANNOUNCEMENT","ANNONCE"],["UPDATE INSTALLIERT","UPDATE INSTALLED","MISE À JOUR INSTALLÉE"],["WAS IST NEU?","WHAT’S NEW?","QUOI DE NEUF ?"],["MEHR INFOS  +","MORE INFO  +","PLUS D’INFOS  +"],["WENIGER INFOS  −","LESS INFO  −","MOINS D’INFOS  −"],["ALLES KLAR · WEITER","GOT IT · CONTINUE","COMPRIS · CONTINUER"],["ÄNDERUNGEN","CHANGES","MODIFICATIONS"],["Fehlerbehebungen und Verbesserungen.","Bug fixes and improvements.","Corrections de bugs et améliorations."],["Weitere Informationen zu diesem Update.","More information about this update.","Plus d’informations sur cette mise à jour."],["Update-Information ist ungültig.","Update information is invalid.","Les informations de mise à jour sont invalides."],["Grafik konnte nicht initialisiert werden.","Graphics could not be initialized.","Impossible d’initialiser les graphismes."],["3D wird von diesem Gerät nicht unterstützt.","3D is not supported on this device.","La 3D n’est pas prise en charge sur cet appareil."],["3D wird von diesem Gerät nicht unterstützt. Bitte die aktuelle App oder einen aktuellen Browser verwenden.","3D is not supported on this device. Please use the latest app or a current browser.","La 3D n’est pas prise en charge sur cet appareil. Veuillez utiliser la dernière version de l’application ou un navigateur récent."],["DON'T STOP: required game elements are missing.","DON'T STOP: required game elements are missing.","DON'T STOP : des éléments requis du jeu sont manquants."],["UNLOCKED","UNLOCKED","DÉBLOQUÉ"],["PLAYER","PLAYER","JOUEUR"],["Spieler","Player","Joueur"],["GLOBALES EVENT","GLOBAL EVENT","ÉVÉNEMENT GLOBAL"],["COINS","COINS","PIÈCES"],["GEMS","GEMS","GEMMES"],["DAILY","DAILY","QUOTIDIEN"],["NORMAL","NORMAL","NORMAL"],["HARDCORE-MODUS","HARDCORE","MODE EXTRÊME"],["CLOUD-SPEICHER","CLOUD-SAVE","SAUVEGARDE CLOUD"]]);


  rows.push(...[["STORY-KAMPAGNE · KAPITELAUSWAHL","STORY CAMPAIGN · CHAPTER SELECT","CAMPAGNE HISTOIRE · CHOIX DU CHAPITRE"],["DIE STADT GEHÖRT DIR ZUR FLUCHT","THE CITY IS YOURS TO ESCAPE","LA VILLE EST À TOI POUR T’ÉCHAPPER"],["DURCHLEBE DIE GESCHICHTE.","RUN THE STORY.","VIS LA CAMPAGNE."],["Fünf Missionen. Fünf Strecken. Ein Runner, der nicht aufgibt. Schließe jedes Kapitelziel ab, um das nächste freizuschalten und Coins zu verdienen.","Five missions. Five routes. One runner who refuses to stop. Complete each chapter objective to unlock the next part of the campaign and earn coins.","Cinq missions. Cinq parcours. Un coureur qui refuse d’abandonner. Terminez chaque objectif pour débloquer le chapitre suivant et gagner des pièces."],["KAMPAGNENFORTSCHRITT","CAMPAIGN PROGRESS","PROGRESSION DE LA CAMPAGNE"],["ABGESCHLOSSENE KAPITEL","CHAPTERS COMPLETED","CHAPITRES TERMINÉS"],["VERFÜGBARES KAPITEL","AVAILABLE CHAPTER","CHAPITRE DISPONIBLE"],["KAPITEL","CHAPTER","CHAPITRE"],["ABGESCHLOSSEN","COMPLETED","TERMINÉ"],["VERFÜGBAR","AVAILABLE","DISPONIBLE"],["GESPERRT","LOCKED","VERROUILLÉ"],["ZIEL","OBJECTIVE","OBJECTIF"],["BELOHNUNG","REWARD","RÉCOMPENSE"],["KAPITEL STARTEN","START CHAPTER","LANCER LE CHAPITRE"],["NOCHMAL SPIELEN","PLAY AGAIN","REJOUER"],["THE FIRST ESCAPE","THE FIRST ESCAPE","LA PREMIÈRE FUITE"],["The city is waking up.","The city is waking up.","La ville se réveille."],["Eine Lieferdrohne ist außer Kontrolle geraten. Finde deinen Rhythmus und bleib auf der Straße.","A delivery drone has lost control. Find your rhythm and stay on the road.","Un drone de livraison a perdu le contrôle. Trouve ton rythme et reste sur la route."],["SURVIVE 35 SECONDS","SURVIVE 35 SECONDS","SURVIS 35 SECONDES"],["NEON PURSUIT","NEON PURSUIT","POURSUITE NÉON"],["The night shift begins.","The night shift begins.","La nuit commence."],["Der Verkehr wird schneller. Weiche einer ganzen Hinderniswelle aus, ohne den Fokus zu verlieren.","Traffic is getting faster. Dodge a full wave without losing your focus.","La circulation s’accélère. Évite une vague entière d’obstacles sans perdre ta concentration."],["DODGE 30 OBSTACLES","DODGE 30 OBSTACLES","ÉVITE 30 OBSTACLES"],["COIN CIRCUIT","COIN CIRCUIT","CIRCUIT DES PIÈCES"],["Every coin counts.","Every coin counts.","Chaque pièce compte."],["Die Strecke ist voller Sammelobjekte. Nimm sichere Spuren und fülle deinen Geldbeutel.","The route is packed with collectibles. Take the safe lines and fill your wallet.","Le parcours regorge d’objets à ramasser. Choisis les voies sûres et remplis ton portefeuille."],["COLLECT 20 COINS","COLLECT 20 COINS","RAMASSE 20 PIÈCES"],["DESERT RUN","DESERT RUN","COURSE DU DÉSERT"],["Heat on the horizon.","Heat on the horizon.","La chaleur à l’horizon."],["Die Straße verschwindet im Sand. Halte deine Combo auf dem langen Abschnitt aufrecht.","The road disappears into the sand. Keep your combo going through the long stretch.","La route disparaît dans le sable. Maintiens ton combo sur cette longue ligne droite."],["REACH A COMBO OF 18","REACH A COMBO OF 18","ATTEINS UN COMBO DE 18"],["THE LAST LINE","THE LAST LINE","LA DERNIÈRE LIGNE"],["One final run.","One final run.","Une dernière course."],["Die Stadt wartet auf deine Flucht. Schaffe die letzte Strecke und übertriff deinen Rekord.","The city is yours to escape. Push through the final route and beat your best.","La ville t’appartient. Termine le dernier parcours et dépasse ton record."],["REACH 12,000 SCORE","REACH 12,000 SCORE","ATTEINS 12 000 POINTS"],["Finde dein Team.","Find your crew.","TROUVE TON ÉQUIPE."],["Die Stadt macht gemeinsam mehr Spaß.","The city is better together.","La ville est plus agréable à plusieurs."],["Suche Runner, gründe einen Clan, erstelle einen privaten Rennraum und vergleiche deine besten Runs mit der Community. Melde dich mit deinem DON'T STOP-Spielerkonto an, um Online-Funktionen zu nutzen.","Search for runners, build a clan, create a private race room and compare your best runs with the community. Sign in with your DON'T STOP player account to use online features.","Trouve des coureurs, crée un clan, ouvre un salon de course privé et compare tes meilleurs scores avec la communauté. Connecte-toi à ton compte joueur DON'T STOP pour utiliser les fonctions en ligne."],["ONLINE-HUB · FREUNDE · CLANS · RENNEN","ONLINE HUB · FRIENDS · CLANS · RACES","HUB EN LIGNE · AMIS · CLANS · COURSES"],["FREUNDE","FRIENDS","AMIS"],["Finde andere Runner und sende Freundschaftsanfragen.","Find other runners and send friend requests.","Trouve d’autres coureurs et envoie des demandes d’ami."],["Spielername suchen…","Search player name…","Rechercher un joueur…"],["SUCHEN","SEARCH","RECHERCHER"],["DEINE FREUNDE & ANFRAGEN","YOUR FRIENDS & REQUESTS","TES AMIS ET DEMANDES"],["AKTUALISIEREN","REFRESH","ACTUALISER"],["Noch keine Freunde oder Anfragen. Suche oben nach einem Spieler.","No friends or requests yet. Search for a player above.","Aucun ami ou demande pour le moment. Recherche un joueur ci-dessus."],["ANNEHMEN","ACCEPT","ACCEPTER"],["ABLEHNEN","DECLINE","REFUSER"],["ENTFERNEN","REMOVE","RETIRER"],["ANFRAGE SENDEN","ADD FRIEND","AJOUTER EN AMI"],["CLANS","CLANS","CLANS"],["BIS ZU 50 MITGLIEDER","UP TO 50 MEMBERS","JUSQU’À 50 MEMBRES"],["Gründe einen Clan oder tritt einem öffentlichen Team bei. Pro Spieler ist jeweils nur ein Clan möglich.","Create a clan or join a public crew. One player can belong to one clan at a time.","Crée un clan ou rejoins une équipe publique. Chaque joueur ne peut appartenir qu’à un seul clan."],["Clan-Name","Clan name","Nom du clan"],["Clan-Kürzel","TAG","TAG"],["Kurze Clan-Beschreibung (optional)","Short clan description (optional)","Courte description du clan (facultatif)"],["CLAN ERSTELLEN","CREATE CLAN","CRÉER UN CLAN"],["DEIN CLAN","YOUR CLAN","TON CLAN"],["MITGLIEDER","MEMBERS","MEMBRES"],["CLAN-MITGLIEDER ANSEHEN","VIEW MEMBERS","VOIR LES MEMBRES"],["CLAN VERLASSEN","LEAVE CLAN","QUITTER LE CLAN"],["Du bist noch in keinem Clan.","You are not in a clan yet.","Tu n’es pas encore dans un clan."],["ÖFFENTLICHE CLANS","PUBLIC CLANS","CLANS PUBLICS"],["Es sind noch keine öffentlichen Clans verfügbar. Gründe den ersten!","No public clans are available yet. Create the first one!","Aucun clan public n’est disponible. Crée le premier !"],["BEITRETEN","JOIN","REJOINDRE"],["VOLL","FULL","COMPLET"],["LIVE-RENNRÄUME","LIVE RACE ROOMS","SALONS DE COURSE EN DIRECT"],["2–4 RUNNER","2–4 RUNNERS","2 À 4 COUREURS"],["Erstelle eine private Lobby und teile den sechsstelligen Code mit Freunden. Alle müssen bereit sein, bevor der Host das Rennen startet.","Create a private lobby and share its six-character code with friends. Everyone must be ready before the host starts the race.","Crée un salon privé et partage le code à six caractères avec tes amis. Tout le monde doit être prêt avant le départ de l’hôte."],["RENNRAUM ERSTELLEN","CREATE RACE ROOM","CRÉER UN SALON"],["6-STELLIGER CODE","6-CHAR CODE","CODE À 6 CARACTÈRES"],["BEITRETEN","JOIN","REJOINDRE"],["DEIN RAUM-CODE","YOUR ROOM CODE","CODE DE TON SALON"],["CODE KOPIEREN","COPY CODE","COPIER LE CODE"],["ICH BIN BEREIT","I'M READY","JE SUIS PRÊT"],["BEREIT ZURÜCKNEHMEN","CANCEL READY","ANNULER PRÊT"],["RENNEN STARTEN","START RACE","LANCER LA COURSE"],["RAUM VERLASSEN","LEAVE","QUITTER"],["Rennen pausiert. Setze fort, wenn du bereit bist.","Race paused. Resume when you are ready.","Course en pause. Reprends quand tu es prêt."],["Rennraum-Code kopiert:","Room code copied:","Code du salon copié :"],["Du hast den Rennraum verlassen.","You left the race room.","Tu as quitté le salon de course."],["RENNEN GESTARTET","RACE STARTED","COURSE LANCÉE"],["ONLINE-RENNEN WIRD VERBUNDEN…","CONNECTING TO RACE ROOM…","CONNEXION AU SALON…"],["LOGIN ERFORDERLICH","SIGN IN REQUIRED","CONNEXION REQUISE"],["VERBINDUNG LIVE","LIVE CONNECTION","CONNEXION EN DIRECT"],["VERBINDE ERNEUT…","RECONNECTING…","RECONNEXION…"],["RAUMZUGRIFF VERWEIGERT","ROOM ACCESS DENIED","ACCÈS AU SALON REFUSÉ"],["VERBINDUNGSWARNUNG","CONNECTION WARNING","AVERTISSEMENT DE CONNEXION"],["LIVE-GEISTERRUNNEN","LIVE GHOST RACE","COURSE FANTÔME EN DIRECT"],["Gegner online","opponents online","adversaires en ligne"],["LIVE-RENNEN","LIVE RACE","COURSE EN DIRECT"],["RANGLISTEN","LEADERBOARDS","CLASSEMENTS"],["ALLES","ALL TIME","TOUT"],["DIESE WOCHE","THIS WEEK","CETTE SEMAINE"],["Bester eingereichter Normal-Run-Score pro Spieler. Scores werden von der Community eingereicht und sind noch nicht gegen Cheats verifiziert.","Best submitted normal-run score per player. Scores are community-submitted and are not yet anti-cheat verified.","Meilleur score de course normale envoyé par joueur. Les scores sont soumis par la communauté et ne sont pas encore vérifiés contre la triche."],["Noch wurden keine Community-Scores eingereicht.","No community scores have been submitted yet.","Aucun score communautaire n’a encore été envoyé."],["Community-Ergebnisse · nicht gegen Cheats verifiziert.","Community results · not anti-cheat verified.","Résultats communautaires · non vérifiés contre la triche."],["Die Rangliste ist eine erste Online-Grundlage. Verifizierte Turniere, Anti-Cheat-Prüfung und Preise sind in diesem Prototyp noch nicht aktiviert.","Competitive rankings are a first online foundation. Verified tournaments, anti-cheat validation and prizes are not enabled in this prototype.","Les classements sont une première base en ligne. Les tournois vérifiés, l’anti-triche et les prix ne sont pas encore activés dans ce prototype."],["Melde dich zuerst auf der Startseite mit deinem Spielerprofil an.","Sign in with your player account on the main menu first.","Connecte-toi d’abord avec ton compte joueur depuis le menu principal."],["Melde dich im Hauptmenü mit deinem Spielerprofil an, um Freunde, Clans und Rennen zu nutzen.","Sign in on the main menu to use friends, clans and races.","Connecte-toi depuis le menu principal pour utiliser les amis, clans et courses."],["Rennraum bereit","Race room ready","Salon prêt"],["Alle Runner müssen bereit sein, bevor der Host startet.","All runners must be ready before the host starts.","Tous les coureurs doivent être prêts avant le départ de l’hôte."],["Clan erstellt. Lade deine Freunde ein.","Clan created. Invite your friends to join.","Clan créé. Invite tes amis à le rejoindre."],["Du bist bereits mit diesem Spieler befreundet.","You are already friends with this player.","Tu es déjà ami avec ce joueur."],["Freundschaftsanfrage angenommen.","Friend request accepted.","Demande d’ami acceptée."],["Freundschaftsanfrage gesendet.","Friend request sent.","Demande d’ami envoyée."],["3D ENDLESS RUNNER","3D ENDLESS RUNNER","RUNNER 3D SANS FIN"],["Dodge traffic, collect coins and explore a living city.","Run through a living city. Dodge traffic, collect coins and keep your combo alive.","Cours dans une ville vivante. Évite le trafic, ramasse des pièces et garde ton combo."],["PLAY 3D","PLAY 3D","JOUER EN 3D"],["ONLINE & CLANS","ONLINE & CLANS","EN LIGNE ET CLANS"],["CLASSIC RUNNER","CLASSIC RUNNER","RUNNER CLASSIQUE"],["STORY MODE","STORY MODE","MODE HISTOIRE"],["RACE FINISHED","RACE FINISHED","COURSE TERMINÉE"],["LEAVE RACE","LEAVE RACE","QUITTER LA COURSE"],["RACE PAUSED","RACE PAUSED","COURSE EN PAUSE"],["START RACE","START RACE","LANCER LA COURSE"],["RESUME RACE","RESUME RACE","REPRENDRE LA COURSE"],["CONNECTING…","CONNECTING…","CONNEXION…"],["LIVE CONNECTION","LIVE CONNECTION","CONNEXION EN DIRECT"],["CONNECTION WARNING","CONNECTION WARNING","AVERTISSEMENT DE CONNEXION"],["CHANNEL DENIED","CHANNEL DENIED","ACCÈS AU CANAL REFUSÉ"],["COMMUNITY SCORE SUBMITTED","COMMUNITY SCORE SUBMITTED","SCORE COMMUNAUTAIRE ENVOYÉ"],["NO RACE ROOM SELECTED","NO RACE ROOM SELECTED","AUCUN SALON SÉLECTIONNÉ"],["CONNECTING TO RACE ROOM","CONNECTING TO RACE ROOM","CONNEXION AU SALON"],["Sign in to your player account to use online features.","Sign in to your player account to use online features.","Connectez-vous à votre compte joueur pour utiliser les fonctions en ligne."],["The city is yours to escape.","The city is yours to escape.","La ville t’appartient pour t’échapper."]]);


  rows.push(...[["3D RUN STARTEN","START 3D RUN","LANCER LA COURSE 3D"],["Laufe durch eine neue, dreidimensionale Stadt.","Run through a new three-dimensional city.","Cours dans une nouvelle ville en trois dimensions."],["STORY-KAMPAGNE","STORY CAMPAIGN","CAMPAGNE HISTOIRE"],["Fünf Kapitel, Missionen und Belohnungen.","Five chapters, missions and rewards.","Cinq chapitres, missions et récompenses."],["FREUNDE & RENNEN","FRIENDS & RACES","AMIS ET COURSES"],["Freunde finden, Clans gründen und Live-Rennen starten.","Find friends, create clans and start live races.","Trouve des amis, crée des clans et lance des courses en direct."],["KLASSISCHER RUN","CLASSIC RUN","COURSE CLASSIQUE"],["Spiele weiterhin die bisherige Runner-Version.","Keep playing the previous runner version.","Continue à jouer à l’ancienne version du runner."],["THE CITY IS YOURS TO ESCAPE","THE CITY IS YOURS TO ESCAPE","LA VILLE T’APPARTIENT POUR T’ÉCHAPPER"],["RUN THE STORY.","RUN THE STORY.","VIS LA CAMPAGNE."],["CHAPTER SELECT","CHAPTER SELECT","CHOIX DU CHAPITRE"],["CAMPAIGN PROGRESS","CAMPAIGN PROGRESS","PROGRESSION DE LA CAMPAGNE"],["CHAPTERS COMPLETED","CHAPTERS COMPLETED","CHAPITRES TERMINÉS"],["AVAILABLE CHAPTER","AVAILABLE CHAPTER","CHAPITRE DISPONIBLE"],["CHAPTER 01","CHAPTER 01","CHAPITRE 01"],["CHAPTER 02","CHAPTER 02","CHAPITRE 02"],["CHAPTER 03","CHAPTER 03","CHAPITRE 03"],["CHAPTER 04","CHAPTER 04","CHAPITRE 04"],["CHAPTER 05","CHAPTER 05","CHAPITRE 05"],["THE FIRST ESCAPE","THE FIRST ESCAPE","LA PREMIÈRE FUITE"],["The city is waking up.","The city is waking up.","La ville se réveille."],["A delivery drone has lost control. Find your rhythm and stay on the road.","A delivery drone has lost control. Find your rhythm and stay on the road.","Un drone de livraison a perdu le contrôle. Trouve ton rythme et reste sur la route."],["NEON PURSUIT","NEON PURSUIT","POURSUITE NÉON"],["The night shift begins.","The night shift begins.","La nuit commence."],["Traffic is getting faster. Dodge a full wave without losing your focus.","Traffic is getting faster. Dodge a full wave without losing your focus.","La circulation s’accélère. Évite une vague entière d’obstacles sans perdre ta concentration."],["COIN CIRCUIT","COIN CIRCUIT","CIRCUIT DES PIÈCES"],["Every coin counts.","Every coin counts.","Chaque pièce compte."],["The route is packed with collectibles. Take the safe lines and fill your wallet.","The route is packed with collectibles. Take the safe lines and fill your wallet.","Le parcours regorge d’objets à ramasser. Choisis les voies sûres et remplis ton portefeuille."],["DESERT RUN","DESERT RUN","COURSE DU DÉSERT"],["Heat on the horizon.","Heat on the horizon.","La chaleur à l’horizon."],["The road disappears into the sand. Keep your combo going through the long stretch.","The road disappears into the sand. Keep your combo going through the long stretch.","La route disparaît dans le sable. Maintiens ton combo sur cette longue ligne droite."],["THE LAST LINE","THE LAST LINE","LA DERNIÈRE LIGNE"],["One final run.","One final run.","Une dernière course."],["The city is yours to escape. Push through the final route and beat your best.","The city is yours to escape. Push through the final route and beat your best.","La ville t’appartient. Termine le dernier parcours et dépasse ton record."],["OBJECTIVE ·","OBJECTIVE ·","OBJECTIF ·"],["REWARD ·","REWARD ·","RÉCOMPENSE ·"],["CHAPTER COMPLETE!","CHAPTER COMPLETE!","CHAPITRE TERMINÉ !"],["Chapter objective not complete yet.","Chapter objective not complete yet.","L’objectif du chapitre n’est pas encore terminé."],["STORY CHAPTER","STORY CHAPTER","CHAPITRE HISTOIRE"],["ONLINE HUB","ONLINE HUB","HUB EN LIGNE"],["FRIENDS · CLANS · RACES","FRIENDS · CLANS · RACES","AMIS · CLANS · COURSES"],["ONLINE · FRIENDS · CLANS · RACES","ONLINE · FRIENDS · CLANS · RACES","EN LIGNE · AMIS · CLANS · COURSES"],["Find your crew.","Find your crew.","TROUVE TON ÉQUIPE."],["The city is better together.","The city is better together.","La ville est plus agréable à plusieurs."],["Search for runners, build a clan, create a private race room and compare your best runs with the community. Sign in with your DON'T STOP player account to use online features.","Search for runners, build a clan, create a private race room and compare your best runs with the community. Sign in with your DON'T STOP player account to use online features.","Trouve des coureurs, crée un clan, ouvre un salon privé et compare tes meilleurs scores avec la communauté. Connecte-toi à ton compte joueur DON'T STOP pour utiliser les fonctions en ligne."],["FRIENDS","FRIENDS","AMIS"],["Find other runners and send friend requests.","Find other runners and send friend requests.","Trouve d’autres coureurs et envoie des demandes d’ami."],["Search player name…","Search player name…","Rechercher un joueur…"],["SEARCH","SEARCH","RECHERCHER"],["YOUR FRIENDS & REQUESTS","YOUR FRIENDS & REQUESTS","TES AMIS ET DEMANDES"],["No friends or requests yet. Search for a player above.","No friends or requests yet. Search for a player above.","Aucun ami ou demande pour le moment. Recherche un joueur ci-dessus."],["No players found.","No players found.","Aucun joueur trouvé."],["No clans are available yet. Create the first one!","No clans are available yet. Create the first one!","Aucun clan n’est disponible. Crée le premier !"],["You are not in a clan yet.","You are not in a clan yet.","Tu n’es pas encore dans un clan."],["CLANS","CLANS","CLANS"],["UP TO 50 MEMBERS","UP TO 50 MEMBERS","JUSQU’À 50 MEMBRES"],["Create a clan or join a public crew. One player can belong to one clan at a time.","Create a clan or join a public crew. One player can belong to one clan at a time.","Crée un clan ou rejoins une équipe publique. Chaque joueur ne peut appartenir qu’à un seul clan."],["Clan name","Clan name","Nom du clan"],["TAG","TAG","TAG"],["Short clan description (optional)","Short clan description (optional)","Courte description du clan (facultatif)"],["CREATE CLAN","CREATE CLAN","CRÉER UN CLAN"],["YOUR CLAN","YOUR CLAN","TON CLAN"],["VIEW MEMBERS","VIEW MEMBERS","VOIR LES MEMBRES"],["LEAVE CLAN","LEAVE CLAN","QUITTER LE CLAN"],["PUBLIC CLANS","PUBLIC CLANS","CLANS PUBLICS"],["JOIN","JOIN","REJOINDRE"],["FULL","FULL","COMPLET"],["LIVE RACE ROOMS","LIVE RACE ROOMS","SALONS DE COURSE EN DIRECT"],["2–4 RUNNERS","2–4 RUNNERS","2 À 4 COUREURS"],["Create a private lobby and share its six-character code with friends. Everyone must be ready before the host starts the race.","Create a private lobby and share its six-character code with friends. Everyone must be ready before the host starts the race.","Crée un salon privé et partage le code à six caractères avec tes amis. Tout le monde doit être prêt avant le départ de l’hôte."],["CREATE RACE ROOM","CREATE RACE ROOM","CRÉER UN SALON"],["6-CHAR CODE","6-CHAR CODE","CODE À 6 CARACTÈRES"],["YOUR ROOM CODE","YOUR ROOM CODE","CODE DE TON SALON"],["COPY CODE","COPY CODE","COPIER LE CODE"],["I'M READY","I'M READY","JE SUIS PRÊT"],["CANCEL READY","CANCEL READY","ANNULER PRÊT"],["START RACE","START RACE","LANCER LA COURSE"],["LEAVE","LEAVE","QUITTER"],["LEADERBOARDS","LEADERBOARDS","CLASSEMENTS"],["ALL TIME","ALL TIME","TOUT"],["THIS WEEK","THIS WEEK","CETTE SEMAINE"],["Best submitted normal-run score per player. Scores are community-submitted and are not yet anti-cheat verified.","Best submitted normal-run score per player. Scores are community-submitted and are not yet anti-cheat verified.","Meilleur score de course normale envoyé par joueur. Les scores sont soumis par la communauté et ne sont pas encore vérifiés contre la triche."],["No community scores have been submitted yet.","No community scores have been submitted yet.","Aucun score communautaire n’a encore été envoyé."],["Community results · not anti-cheat verified.","Community results · not anti-cheat verified.","Résultats communautaires · non vérifiés contre la triche."],["Competitive rankings are a first online foundation. Verified tournaments, anti-cheat validation and prizes are not enabled in this prototype.","Competitive rankings are a first online foundation. Verified tournaments, anti-cheat validation and prizes are not enabled in this prototype.","Les classements sont une première base en ligne. Les tournois vérifiés, l’anti-triche et les prix ne sont pas encore activés dans ce prototype."],["Sign in on the main menu to use friends, clans and races.","Sign in on the main menu to use friends, clans and races.","Connecte-toi depuis le menu principal pour utiliser les amis, clans et courses."],["Sign in with your player account on the main menu first.","Sign in with your player account on the main menu first.","Connecte-toi d’abord avec ton compte joueur depuis le menu principal."],["LEVEL","LEVEL","NIVEAU"],["MEMBERS","MEMBERS","MEMBRES"],["HOST","HOST","HÔTE"],["RUNNER","RUNNER","COUREUR"],["READY","READY","PRÊT"],["NOT READY","NOT READY","PAS PRÊT"],["Connecting to the race…","Connecting to the race…","Connexion à la course…"],["All runners must be ready before the host starts.","All runners must be ready before the host starts.","Tous les coureurs doivent être prêts avant le départ de l’hôte."],["Invite at least one more runner before starting.","Invite at least one more runner before starting.","Invite au moins un autre coureur avant de commencer."],["No open lobby was found for that code.","No open lobby was found for that code.","Aucun salon ouvert n’a été trouvé pour ce code."],["RACE FINISHED","RACE FINISHED","COURSE TERMINÉE"],["LEAVE RACE","LEAVE RACE","QUITTER LA COURSE"],["PLAY AGAIN","PLAY AGAIN","REJOUER"],["START CHAPTER","START CHAPTER","LANCER LE CHAPITRE"],["RETRY CHAPTER","RETRY CHAPTER","REJOUER LE CHAPITRE"],["RACE PAUSED","RACE PAUSED","COURSE EN PAUSE"],["RESUME RACE","RESUME RACE","REPRENDRE LA COURSE"],["CONNECTING…","CONNECTING…","CONNEXION…"],["CONNECTING TO RACE ROOM","CONNECTING TO RACE ROOM","CONNEXION AU SALON"],["LIVE CONNECTION","LIVE CONNECTION","CONNEXION EN DIRECT"],["RECONNECTING…","RECONNECTING…","RECONNEXION…"],["CHANNEL DENIED","CHANNEL DENIED","ACCÈS AU CANAL REFUSÉ"],["LOGIN REQUIRED","LOGIN REQUIRED","CONNEXION REQUISE"],["CONNECTION WARNING","CONNECTION WARNING","AVERTISSEMENT DE CONNEXION"],["COMMUNITY SCORE SUBMITTED","COMMUNITY SCORE SUBMITTED","SCORE COMMUNAUTAIRE ENVOYÉ"],["Sign in to your player account to use online features.","Sign in to your player account to use online features.","Connectez-vous à votre compte joueur pour utiliser les fonctions en ligne."],["NO RACE ROOM SELECTED","NO RACE ROOM SELECTED","AUCUN SALON SÉLECTIONNÉ"],["CONNECTING TO RACE ROOM","CONNECTING TO RACE ROOM","CONNEXION AU SALON"],["SAVED","SAVED","ENREGISTRÉ"],["SCORE","SCORE","SCORE"],["BEST","BEST","RECORD"],["COINS","COINS","PIÈCES"],["STORY","STORY","HISTOIRE"],["RACE","RACE","COURSE"],["LEFT","LEFT","GAUCHE"],["MIDDLE","MIDDLE","CENTRE"],["RIGHT","RIGHT","DROITE"],["CLEAR","CLEAR","LIBRE"],["DANGER","DANGER","DANGER"],["LANE OVERVIEW · RED = OBSTACLE","LANE OVERVIEW · RED = OBSTACLE","APERÇU DES VOIES · ROUGE = OBSTACLE"],["WARNING","WARNING","ATTENTION"],["UNTIL OBSTACLE","UNTIL OBSTACLE","AVANT L’OBSTACLE"],["MOVE TO","MOVE TO","ALLER À"],["SHIELD ACTIVE","SHIELD ACTIVE","BOUCLIER ACTIVÉ"],["REMAINING","REMAINING","RESTANT"],["HIT!","HIT!","TOUCHÉ !"],["COIN COLLECTED","COIN COLLECTED","PIÈCE RAMASSÉE"],["PERFECT DODGE","PERFECT DODGE","ESQUIVE PARFAITE"],["NEW HIGH SCORE!","NEW HIGH SCORE!","NOUVEAU RECORD !"],["Coins collected:","Coins collected:","Pièces collectées :"],["Dodged:","Dodged:","Esquives :"],["Shields used:","Shields used:","Boucliers utilisés :"],["Saved run: Level","Saved run: Level","Course sauvegardée : niveau"],["seconds","seconds","secondes"],["UPDATE","UPDATE","MISE À JOUR"],["Please sign in first.","Please sign in first.","Veuillez d’abord vous connecter."],["Room code copied:","Room code copied:","Code du salon copié :"],["No friends or requests yet. Search for a player above.","No friends or requests yet. Search for a player above.","Aucun ami ou demande pour le moment. Recherche un joueur ci-dessus."],["You are already friends with this player.","You are already friends with this player.","Tu es déjà ami avec ce joueur."],["Friend request accepted.","Friend request accepted.","Demande d’ami acceptée."],["Friend request sent.","Friend request sent.","Demande d’ami envoyée."],["Clan created. Invite your friends to join.","Clan created. Invite your friends to join.","Clan créé. Invite tes amis à le rejoindre."],["You left the race room.","You left the race room.","Tu as quitté le salon de course."],["Every runner must be ready before the race can start.","Every runner must be ready before the race can start.","Tous les coureurs doivent être prêts avant le départ."]]);

  rows.push(...[
    ["SPIEL STARTEN","START GAME","COMMENCER"],
    ["Laufe durch drei lebendige Stadtteile: Neon City, Industrie und Skyline.","Run through three living districts: Neon City, Industrial and Skyline.","Cours à travers trois quartiers vivants : Neon City, industriel et Skyline."],
    ["ENDLESS RUN","ENDLESS RUN","COURSE SANS FIN"],
    ["SPIELEN","PLAY","JOUER"],
    ["RETURN TO MAIN MENU","ZURÜCK ZUM HAUPTMENÜ","RETOURNER AU MENU PRINCIPAL"],
    ["JETZT IM BROWSER SPIELEN","PLAY IN BROWSER NOW","JOUER MAINTENANT DANS LE NAVIGATEUR"],
    ["Spiele DONT STOP direkt im Browser in der neuen World-2.0-Spielwelt. Das signierte Android-Update wird nach Abschluss der Release-Prüfung bereitgestellt.","Play DONT STOP directly in your browser in the new World 2.0 world. The signed Android update will be available after release checks are complete.","Jouez à DONT STOP directement dans votre navigateur dans le nouvel univers World 2.0. La mise à jour Android signée sera disponible après les vérifications de publication."],
    ["BISHERIGE ANDROID-APP HERUNTERLADEN (1.3.37)","DOWNLOAD PREVIOUS ANDROID APP (1.3.37)","TÉLÉCHARGER L’ANCIENNE APPLICATION ANDROID (1.3.37)"],
    ["ANDROID-APP HERUNTERLADEN","DOWNLOAD ANDROID APP","TÉLÉCHARGER L’APPLICATION ANDROID"],
    ["Die Android-App 1.5.0 ist jetzt verfügbar.","The Android app 1.5.0 is now available.","L’application Android 1.5.0 est maintenant disponible."],
    ["WORLD 2.0 · ENDLESS RUNNER","WORLD 2.0 · ENDLESS RUNNER","WORLD 2.0 · COURSE SANS FIN"],
    ["🏁 ENDLESS RUN","🏁 ENDLESS RUN","🏁 COURSE SANS FIN"],
    ["Saved run · Level ","Gespeicherter Run · Level ","Course sauvegardée · Niveau "],
    ["Die Spielwelt konnte nicht gestartet werden. Bitte öffne das Spiel auf einem Gerät mit WebGL-Unterstützung.","The game world could not start. Please open the game on a device with WebGL support.","Le monde du jeu n’a pas pu démarrer. Ouvre le jeu sur un appareil compatible WebGL."],
    ["Story-Fortschritt wird mit deinem bestehenden Spielstand gespeichert. Melde dich an, um ihn zwischen Geräten zu synchronisieren. Alle Kapitel werden im selben 3D-Runner wie das Hauptspiel gespielt.","Story progress is saved with your existing player save. Sign in to sync it between devices. Every chapter is played in the same 3D runner as the main game.","La progression de l’histoire est enregistrée avec ta sauvegarde existante. Connecte-toi pour la synchroniser entre tes appareils. Tous les chapitres se jouent dans le même runner 3D que le jeu principal."]
  ]);

  for (const [de, en, fr] of rows) {
    maps.en.set(de, en);
    maps.de.set(en, de);
    maps.fr.set(de, fr);
    maps.fr.set(en, fr);
  }


  const nextGenGerman = [["THE CITY IS YOURS TO ESCAPE","DIE STADT GEHÖRT DIR ZUR FLUCHT"],["RUN THE STORY.","ERLEBE DIE GESCHICHTE."],["CHAPTER SELECT","KAPITELAUSWAHL"],["CAMPAIGN PROGRESS","KAMPAGNENFORTSCHRITT"],["CHAPTERS COMPLETED","ABGESCHLOSSENE KAPITEL"],["AVAILABLE CHAPTER","VERFÜGBARES KAPITEL"],["CHAPTER 01","KAPITEL 01"],["CHAPTER 02","KAPITEL 02"],["CHAPTER 03","KAPITEL 03"],["CHAPTER 04","KAPITEL 04"],["CHAPTER 05","KAPITEL 05"],["THE FIRST ESCAPE","DIE ERSTE FLUCHT"],["The city is waking up.","Die Stadt erwacht."],["A delivery drone has lost control. Find your rhythm and stay on the road.","Eine Lieferdrohne ist außer Kontrolle geraten. Finde deinen Rhythmus und bleib auf der Straße."],["SURVIVE 35 SECONDS","ÜBERLEBE 35 SEKUNDEN"],["NEON PURSUIT","NEON-VERFOLGUNG"],["The night shift begins.","Die Nachtschicht beginnt."],["Traffic is getting faster. Dodge a full wave without losing your focus.","Der Verkehr wird schneller. Weiche einer ganzen Hinderniswelle aus, ohne den Fokus zu verlieren."],["DODGE 30 OBSTACLES","WEICHE 30 HINDERNISSEN AUS"],["COIN CIRCUIT","COIN-KREISLAUF"],["Every coin counts.","Jede Münze zählt."],["The route is packed with collectibles. Take the safe lines and fill your wallet.","Die Strecke ist voller Sammelobjekte. Nimm die sicheren Spuren und fülle deinen Geldbeutel."],["COLLECT 20 COINS","SAMMLE 20 COINS"],["DESERT RUN","WÜSTENRUN"],["Heat on the horizon.","Hitze am Horizont."],["The road disappears into the sand. Keep your combo going through the long stretch.","Die Straße verschwindet im Sand. Halte deine Combo auf der langen Strecke aufrecht."],["REACH A COMBO OF 18","ERREICHE EINE COMBO VON 18"],["THE LAST LINE","DIE LETZTE LINIE"],["One final run.","Ein letzter Run."],["The city is yours to escape. Push through the final route and beat your best.","Die Stadt wartet auf deine Flucht. Schaffe die letzte Strecke und übertriff deinen Rekord."],["REACH 12,000 SCORE","ERREICHE 12.000 PUNKTE"],["OBJECTIVE ·","ZIEL ·"],["REWARD ·","BELOHNUNG ·"],["CHAPTER COMPLETE!","KAPITEL ABGESCHLOSSEN!"],["Chapter objective not complete yet.","Das Kapitelziel ist noch nicht abgeschlossen."],["STORY CHAPTER","STORY-KAPITEL"],["ONLINE HUB","ONLINE-HUB"],["FRIENDS · CLANS · RACES","FREUNDE · CLANS · RENNEN"],["ONLINE · FRIENDS · CLANS · RACES","ONLINE · FREUNDE · CLANS · RENNEN"],["Find your crew.","Finde dein Team."],["The city is better together.","Gemeinsam macht die Stadt mehr Spaß."],["Search for runners, build a clan, create a private race room and compare your best runs with the community. Sign in with your DON'T STOP player account to use online features.","Suche nach Runnern, gründe einen Clan, erstelle einen privaten Rennraum und vergleiche deine besten Runs mit der Community. Melde dich mit deinem DON'T STOP-Spielerkonto an, um Online-Funktionen zu nutzen."],["FRIENDS","FREUNDE"],["Find other runners and send friend requests.","Finde andere Runner und sende Freundschaftsanfragen."],["Search player name…","Spielername suchen…"],["SEARCH","SUCHEN"],["YOUR FRIENDS & REQUESTS","DEINE FREUNDE & ANFRAGEN"],["No friends or requests yet. Search for a player above.","Noch keine Freunde oder Anfragen. Suche oben nach einem Spieler."],["No players found.","Keine Spieler gefunden."],["No clans are available yet. Create the first one!","Es sind noch keine Clans verfügbar. Gründe den ersten!"],["You are not in a clan yet.","Du bist noch in keinem Clan."],["CLANS","CLANS"],["UP TO 50 MEMBERS","BIS ZU 50 MITGLIEDER"],["Create a clan or join a public crew. One player can belong to one clan at a time.","Gründe einen Clan oder tritt einem öffentlichen Team bei. Jeder Spieler kann nur einem Clan angehören."],["Clan name","Clan-Name"],["TAG","KÜRZEL"],["Short clan description (optional)","Kurze Clan-Beschreibung (optional)"],["CREATE CLAN","CLAN ERSTELLEN"],["YOUR CLAN","DEIN CLAN"],["VIEW MEMBERS","MITGLIEDER ANSEHEN"],["LEAVE CLAN","CLAN VERLASSEN"],["PUBLIC CLANS","ÖFFENTLICHE CLANS"],["JOIN","BEITRETEN"],["FULL","VOLL"],["LIVE RACE ROOMS","LIVE-RENNRÄUME"],["2–4 RUNNERS","2–4 RUNNER"],["Create a private lobby and share its six-character code with friends. Everyone must be ready before the host starts the race.","Erstelle eine private Lobby und teile den sechsstelligen Code mit Freunden. Alle müssen bereit sein, bevor der Host das Rennen startet."],["CREATE RACE ROOM","RENNRAUM ERSTELLEN"],["6-CHAR CODE","6-STELLIGER CODE"],["YOUR ROOM CODE","DEIN RAUM-CODE"],["COPY CODE","CODE KOPIEREN"],["I'M READY","ICH BIN BEREIT"],["CANCEL READY","BEREITSCHAFT AUFHEBEN"],["START RACE","RENNEN STARTEN"],["LEAVE","VERLASSEN"],["LEADERBOARDS","RANGLISTEN"],["ALL TIME","GESAMT"],["THIS WEEK","DIESE WOCHE"],["Best submitted normal-run score per player. Scores are community-submitted and are not yet anti-cheat verified.","Bester eingereichter Normal-Run-Score pro Spieler. Die Scores werden von der Community eingereicht und sind noch nicht gegen Cheats verifiziert."],["No community scores have been submitted yet.","Es wurden noch keine Community-Scores eingereicht."],["Community results · not anti-cheat verified.","Community-Ergebnisse · nicht gegen Cheats verifiziert."],["Competitive rankings are a first online foundation. Verified tournaments, anti-cheat validation and prizes are not enabled in this prototype.","Die Ranglisten sind eine erste Online-Grundlage. Verifizierte Turniere, Anti-Cheat-Prüfung und Preise sind in diesem Prototyp noch nicht aktiviert."],["Sign in on the main menu to use friends, clans and races.","Melde dich im Hauptmenü mit deinem Spielerprofil an, um Freunde, Clans und Rennen zu nutzen."],["Sign in with your player account on the main menu first.","Melde dich zuerst im Hauptmenü mit deinem Spielerprofil an."],["LEVEL","LEVEL"],["MEMBERS","MITGLIEDER"],["HOST","HOST"],["RUNNER","RUNNER"],["READY","BEREIT"],["NOT READY","NICHT BEREIT"],["Connecting to the race…","Verbindung zum Rennen wird hergestellt…"],["All runners must be ready before the host starts.","Alle Runner müssen bereit sein, bevor der Host startet."],["Invite at least one more runner before starting.","Lade mindestens einen weiteren Runner ein, bevor du startest."],["No open lobby was found for that code.","Für diesen Code wurde keine offene Lobby gefunden."],["RACE FINISHED","RENNEN BEENDET"],["LEAVE RACE","RENNEN VERLASSEN"],["PLAY AGAIN","NOCHMAL SPIELEN"],["START CHAPTER","KAPITEL STARTEN"],["RETRY CHAPTER","KAPITEL WIEDERHOLEN"],["RACE PAUSED","RENNEN PAUSIERT"],["RESUME RACE","RENNEN FORTSETZEN"],["CONNECTING…","VERBINDET…"],["CONNECTING TO RACE ROOM","VERBINDUNG ZUM RENNRAUM"],["LIVE CONNECTION","LIVE-VERBINDUNG"],["RECONNECTING…","VERBINDET ERNEUT…"],["CHANNEL DENIED","KANALZUGRIFF VERWEIGERT"],["LOGIN REQUIRED","ANMELDUNG ERFORDERLICH"],["CONNECTION WARNING","VERBINDUNGSWARNUNG"],["COMMUNITY SCORE SUBMITTED","COMMUNITY-SCORE EINGEREICHT"],["Sign in to your player account to use online features.","Melde dich mit deinem Spielerkonto an, um Online-Funktionen zu nutzen."],["NO RACE ROOM SELECTED","KEIN RENNRAUM AUSGEWÄHLT"],["SAVED","GESPEICHERT"],["SCORE","PUNKTE"],["BEST","BESTWERT"],["COINS","COINS"],["STORY","STORY"],["RACE","RENNEN"],["LEFT","LINKS"],["MIDDLE","MITTE"],["RIGHT","RECHTS"],["CLEAR","FREI"],["DANGER","GEFAHR"],["LANE OVERVIEW · RED = OBSTACLE","SPURÜBERSICHT · ROT = HINDERNIS"],["WARNING","ACHTUNG"],["UNTIL OBSTACLE","BIS ZUM HINDERNIS"],["MOVE TO","WECHSLE NACH"],["SHIELD ACTIVE","SCHILD AKTIV"],["REMAINING","ÜBRIG"],["HIT!","GETROFFEN!"],["COIN COLLECTED","COIN GESAMMELT"],["PERFECT DODGE","PERFEKT AUSGEWICHEN"],["NEW HIGH SCORE!","NEUER REKORD!"],["Coins collected:","Gesammelte Coins:"],["Dodged:","Ausgewichen:"],["Shields used:","Verwendete Schilde:"],["Saved run: Level","Gespeicherter Run: Level"],["seconds","Sekunden"],["UPDATE","UPDATE"],["Please sign in first.","Bitte melde dich zuerst an."],["Room code copied:","Raum-Code kopiert:"],["You are already friends with this player.","Du bist mit diesem Spieler bereits befreundet."],["Friend request accepted.","Freundschaftsanfrage angenommen."],["Friend request sent.","Freundschaftsanfrage gesendet."],["Clan created. Invite your friends to join.","Clan erstellt. Lade deine Freunde ein."],["You left the race room.","Du hast den Rennraum verlassen."],["Every runner must be ready before the race can start.","Alle Runner müssen bereit sein, bevor das Rennen starten kann."],["The city is yours to escape.","Die Stadt wartet auf deine Flucht."],["OPEN CLASSIC GAME","KLASSISCHES SPIEL ÖFFNEN"],["PLAY 3D","3D SPIELEN"],["ONLINE & CLANS","ONLINE & CLANS"],["CLASSIC RUNNER","KLASSISCHER RUNNER"],["STORY MODE","STORY-MODUS"],["START RACE","RENNEN STARTEN"],["RESUME RACE","RENNEN FORTSETZEN"],["THIS STORY CHAPTER IS LOCKED","DIESES STORY-KAPITEL IST GESPERRT"],["NO RACE ROOM SELECTED","KEIN RENNRAUM AUSGEWÄHLT"],["CONNECTING TO RACE ROOM","VERBINDUNG ZUM RENNRAUM"],["COMMUNITY SCORE SUBMITTED","COMMUNITY-SCORE EINGEREICHT"],[" opponents online"," Gegner online"],["opponents online","Gegner online"],["Saved 3D run · Level ","Gespeicherter 3D-Run · Level "],[" coins."," Coins."],[" seconds · "," Sekunden · "],["Connecting to the race…","Verbindung zum Rennen wird hergestellt…"],["CLOUD-SAVE","CLOUD-SPEICHER"],["SAVE ERROR","SPEICHERFEHLER"]];
  for (const [english, german] of nextGenGerman) maps.de.set(english, german);

  // Normalize common words used inside variable reward and progress messages.
  maps.fr.set('Coins', 'pièces');
  maps.fr.set('coins', 'pièces');
  maps.fr.set('Coin', 'pièce');
  maps.fr.set('coin', 'pièce');
  maps.fr.set('Gems', 'gemmes');
  maps.fr.set('gems', 'gemmes');
  maps.fr.set('Level', 'niveau');
  maps.fr.set('level', 'niveau');
  maps.fr.set('Run', 'course');
  maps.fr.set('Runs', 'courses');
  maps.fr.set('run', 'course');
  maps.fr.set('runs', 'courses');
  function currentLanguage() {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      if (VALID.has(value)) return value;
    } catch {}
    try {
      const saved = window.DontStopSave?.read?.();
      if (saved?.settings?.languageCustom === true && VALID.has(saved.settings.language)) return saved.settings.language;
    } catch {}
    return 'en';
  }
  let language = currentLanguage();
  const originalText = new WeakMap();
  const originalAttributes = new WeakMap();

  function dynamicTranslate(value, lang) {
    let match;
    if (lang === 'en') {
      if ((match = value.match(/^Freigeschaltet: (.+)$/i))) return 'Unlocked: ' + match[1];
      if ((match = value.match(/^Chest kostet (.+) Coins\.$/i))) return 'This chest costs ' + match[1] + ' coins.';
      if ((match = value.match(/^🎮 DAILY CHALLENGE: Level (\d+) • 1 Versuch • Best (.+)$/i))) return '🎮 DAILY CHALLENGE: Level ' + match[1] + ' • 1 attempt • Best ' + match[2];
      if ((match = value.match(/^💀 HARDCORE MODE • Best Score (.+) • Keine Upgrades$/i))) return '💀 HARDCORE MODE • Best score ' + match[1] + ' • No upgrades';
      if ((match = value.match(/^👑 PRESTIGE (\d+)! \+(\d+) Gems$/i))) return '👑 PRESTIGE ' + match[1] + '! +' + match[2] + ' gems';
      if ((match = value.match(/^Level (\d+) ausgewählt\.$/i))) return 'Level ' + match[1] + ' selected.';
      if ((match = value.match(/^Level (\d+) freigeschaltet\.$/i))) return 'Level ' + match[1] + ' unlocked.';
      if ((match = value.match(/^Level (\d+) verbessert\.$/i))) return 'Level ' + match[1] + ' upgraded.';
      if ((match = value.match(/^Level (\d+)$/i))) return 'Level ' + match[1];
      if ((match = value.match(/^LEVEL (\d+)$/i))) return 'LEVEL ' + match[1];
      if ((match = value.match(/^(\d+) • (.+)$/i))) return match[1] + ' • ' + (maps.en.get(match[2]) || match[2]);
      if ((match = value.match(/^(LINKS|MITTE|RECHTS) · (GEFAHR|FREI)$/i))) return (maps.en.get(match[1]) || match[1]) + ' · ' + (match[2] === 'GEFAHR' ? 'DANGER' : 'CLEAR');
      if ((match = value.match(/^(.+) ausgewählt\.$/i))) return match[1] + ' selected.';
      if ((match = value.match(/^(.+) · Level (\d+) • (.+)$/i))) return (maps.en.get(match[1]) || match[1]) + ' · Level ' + match[2] + ' • ' + (maps.en.get(match[3]) || match[3]);
      if ((match = value.match(/^Du brauchst (.+) Coins für diese Truhe\.$/i))) return 'You need ' + match[1] + ' coins for this chest.';
      if ((match = value.match(/^Du brauchst (.+) Coins\.$/i))) return 'You need ' + match[1] + ' coins.';
      if ((match = value.match(/^(.+) ausgerüstet\.?$/i))) return match[1] + ' equipped.';
      if ((match = value.match(/^(\d+) Treffer-Puffer$/i))) return match[1] + ' hit buffers';
      if ((match = value.match(/^(\d+) Tage in Folge · Tagesbelohnung$/i))) return match[1] + '-day streak · daily reward';
      if ((match = value.match(/^(\d+) Tage Daily-Streak · heute abholen\.$/i))) return match[1] + '-day daily streak · claim yours today.';
      if ((match = value.match(/^\+([\d.,]+) Coins warten$/i))) return '+' + match[1] + ' coins waiting';
      if ((match = value.match(/^ADMIN: \+(.+) Coins gutgeschrieben\.$/i))) return 'ADMIN: +' + match[1] + ' coins added.';
      if ((match = value.match(/^🎁 \+(.+) Coins\.$/i))) return '🎁 +' + match[1] + ' coins.';
      if ((match = value.match(/^Mission geschafft: \+(.+) Coins\.$/i))) return 'Mission completed: +' + match[1] + ' coins.';
      if ((match = value.match(/^TRUHEN-GEWINN: (.+)$/i))) return 'CHEST REWARD: ' + match[1];
      if ((match = value.match(/^Truhe geöffnet: (.+)$/i))) return 'Chest opened: ' + match[1];
      if ((match = value.match(/^(.+) auf Level (\d+) verbessert\.$/i))) return match[1] + ' upgraded to level ' + match[2] + '.';
      if ((match = value.match(/^Diese Welt wird ab Level (\d+) freigeschaltet\.$/i))) return 'This world unlocks at level ' + match[1] + '.';
      if ((match = value.match(/^LEVEL (\d+) ERREICHT$/i))) return 'LEVEL ' + match[1] + ' REACHED';
      if ((match = value.match(/^LEVEL (\d+) · (.+)$/i))) return 'LEVEL ' + match[1] + ' · ' + (maps.en.get(match[2]) || match[2]);
      if ((match = value.match(/^Gespeicherter Run: Level (\d+) · (.+) Sekunden · (.+) Coins\.$/i))) return 'Saved run: Level ' + match[1] + ' · ' + match[2] + ' seconds · ' + match[3] + ' coins.';
      if ((match = value.match(/^ACHTUNG · (.+) s BIS ZUM HINDERNIS$/i))) return 'WARNING · ' + match[1] + ' s UNTIL OBSTACLE';
      if ((match = value.match(/^ACHTUNG · (.+) s · WECHSLE NACH (.+)$/i))) return 'WARNING · ' + match[1] + ' s · MOVE TO ' + (maps.en.get(match[2]) || match[2]);
      if ((match = value.match(/^PERFEKT AUSGEWICHEN · COMBO (\d+)$/i))) return 'PERFECT DODGE · COMBO ' + match[1];
      if ((match = value.match(/^SCHILD AKTIV · (\d+) ÜBRIG$/i))) return 'SHIELD ACTIVE · ' + match[1] + ' REMAINING';
      if ((match = value.match(/^([\d.,]+) von ([\d.,]+) geladen$/i))) return match[1] + ' of ' + match[2] + ' downloaded';
      if ((match = value.match(/^Neue Version (.+) ist bereit\.$/i))) return 'New version ' + match[1] + ' is ready.';
    }
    if (lang === 'fr') {
      if ((match = value.match(/^Freigeschaltet: (.+)$/i))) return 'Débloqué : ' + match[1];
      if ((match = value.match(/^Chest kostet (.+) Coins\.$/i))) return 'Ce coffre coûte ' + match[1] + ' pièces.';
      if ((match = value.match(/^🎮 DAILY CHALLENGE: Level (\d+) • 1 Versuch • Best (.+)$/i))) return '🎮 DÉFI QUOTIDIEN : niveau ' + match[1] + ' • 1 tentative • record ' + match[2];
      if ((match = value.match(/^💀 HARDCORE MODE • Best Score (.+) • Keine Upgrades$/i))) return '💀 MODE EXTRÊME • Meilleur score ' + match[1] + ' • Aucune amélioration';
      if ((match = value.match(/^👑 PRESTIGE (\d+)! \+(\d+) Gems$/i))) return '👑 PRESTIGE ' + match[1] + ' ! +' + match[2] + ' gemmes';
      if ((match = value.match(/^Level (\d+) ausgewählt\.$/i))) return 'Niveau ' + match[1] + ' sélectionné.';
      if ((match = value.match(/^Level (\d+) freigeschaltet\.$/i))) return 'Niveau ' + match[1] + ' débloqué.';
      if ((match = value.match(/^Level (\d+) verbessert\.$/i))) return 'Niveau ' + match[1] + ' amélioré.';
      if ((match = value.match(/^Du brauchst (.+) Coins für diese Truhe\.$/i))) return 'Vous avez besoin de ' + match[1] + ' pièces pour ce coffre.';
      if ((match = value.match(/^Du brauchst (.+) Coins\.$/i))) return 'Vous avez besoin de ' + match[1] + ' pièces.';
      if ((match = value.match(/^LEVEL (\d+)$/i))) return 'NIVEAU ' + match[1];
      if ((match = value.match(/^(\d+) • (.+)$/i))) return match[1] + ' • ' + (maps.fr.get(match[2]) || match[2]);
      if ((match = value.match(/^(LINKS|MITTE|RECHTS) · (GEFAHR|FREI)$/i))) return (maps.fr.get(match[1]) || match[1]) + ' · ' + (match[2] === 'GEFAHR' ? 'DANGER' : 'LIBRE');
      if ((match = value.match(/^(.+) ausgewählt\.$/i))) return match[1] + ' sélectionné.';
      if ((match = value.match(/^(.+) · Level (\d+) • (.+)$/i))) return (maps.fr.get(match[1]) || match[1]) + ' · Niveau ' + match[2] + ' • ' + (maps.fr.get(match[3]) || match[3]);
      if ((match = value.match(/^(.+) ausgerüstet\.?$/i))) return match[1] + ' équipé.';
      if ((match = value.match(/^(\d+) Treffer-Puffer$/i))) return match[1] + ' protections contre les impacts';
      if ((match = value.match(/^(\d+) Tage in Folge · Tagesbelohnung$/i))) return 'Série de ' + match[1] + ' jours · récompense quotidienne';
      if ((match = value.match(/^(\d+) Tage Daily-Streak · heute abholen\.$/i))) return 'Série quotidienne de ' + match[1] + ' jours · récupérez-la aujourd’hui.';
      if ((match = value.match(/^\+([\d.,]+) Coins warten$/i))) return '+' + match[1] + ' pièces en attente';
      if ((match = value.match(/^ADMIN: \+(.+) Coins gutgeschrieben\.$/i))) return 'ADMIN : +' + match[1] + ' pièces ajoutées.';
      if ((match = value.match(/^🎁 \+(.+) Coins\.$/i))) return '🎁 +' + match[1] + ' pièces.';
      if ((match = value.match(/^Mission geschafft: \+(.+) Coins\.$/i))) return 'Mission terminée : +' + match[1] + ' pièces.';
      if ((match = value.match(/^TRUHEN-GEWINN: (.+)$/i))) return 'GAIN DU COFFRE : ' + match[1];
      if ((match = value.match(/^Truhe geöffnet: (.+)$/i))) return 'Coffre ouvert : ' + match[1];
      if ((match = value.match(/^(.+) auf Level (\d+) verbessert\.$/i))) return match[1] + ' amélioré au niveau ' + match[2] + '.';
      if ((match = value.match(/^Diese Welt wird ab Level (\d+) freigeschaltet\.$/i))) return 'Ce monde se débloque au niveau ' + match[1] + '.';
      if ((match = value.match(/^LEVEL (\d+) ERREICHT$/i))) return 'NIVEAU ' + match[1] + ' ATTEINT';
      if ((match = value.match(/^LEVEL (\d+) · (.+)$/i))) return 'NIVEAU ' + match[1] + ' · ' + (maps.fr.get(match[2]) || match[2]);
      if ((match = value.match(/^Gespeicherter Run: Level (\d+) · (.+) Sekunden · (.+) Coins\.$/i))) return 'Course sauvegardée : niveau ' + match[1] + ' · ' + match[2] + ' secondes · ' + match[3] + ' pièces.';
      if ((match = value.match(/^ACHTUNG · (.+) s BIS ZUM HINDERNIS$/i))) return 'ATTENTION · ' + match[1] + ' s AVANT L’OBSTACLE';
      if ((match = value.match(/^ACHTUNG · (.+) s · WECHSLE NACH (.+)$/i))) return 'ATTENTION · ' + match[1] + ' s · ALLEZ À ' + (maps.fr.get(match[2]) || match[2]);
      if ((match = value.match(/^PERFEKT AUSGEWICHEN · COMBO (\d+)$/i))) return 'ESQUIVE PARFAITE · COMBO ' + match[1];
      if ((match = value.match(/^SCHILD AKTIV · (\d+) ÜBRIG$/i))) return 'BOUCLIER ACTIVÉ · ' + match[1] + ' RESTANT';
      if ((match = value.match(/^([\d.,]+) von ([\d.,]+) geladen$/i))) return match[1] + ' sur ' + match[2] + ' téléchargés';
      if ((match = value.match(/^Neue Version (.+) ist bereit\.$/i))) return 'La nouvelle version ' + match[1] + ' est prête.';
    }
    if (lang === 'en') {
      if ((match = value.match(/^LEVEL (\d+) \/ (\d+)$/i))) return 'LEVEL ' + match[1] + ' / ' + match[2];
      if ((match = value.match(/^Prestige (\d+) starten\? Coins, Level und Upgrades werden zurückgesetzt\. Runner und Trails bleiben erhalten\.$/i))) return 'Start Prestige ' + match[1] + '? Coins, levels and upgrades will be reset. Runners and trails will remain unlocked.';
      if ((match = value.match(/^PRESTIGE (\d+) erreicht · \+(\d+) Gems\.$/i))) return 'PRESTIGE ' + match[1] + ' REACHED · +' + match[2] + ' GEMS';
      if ((match = value.match(/^(.+)\. Diese Welt ist jetzt für deine Runs verfügbar\.$/i))) return (maps.en.get(match[1] + '.') || match[1]) + '. This world is now available for your runs.';
      if ((match = value.match(/^DON’T STOP Version (.+) ist bereit\.$/i))) return 'DON’T STOP version ' + match[1] + ' is ready.';
      if (value === 'UPDATE INSTALLIERT') return 'UPDATE INSTALLED';
      if ((match = value.match(/^UPDATE (\d+\.\d+(?:\.\d+)?(?:[-+][\w.-]+)?)$/i))) return 'UPDATE ' + match[1];
    }
    if (lang === 'fr') {
      if ((match = value.match(/^LEVEL (\d+) \/ (\d+)$/i))) return 'NIVEAU ' + match[1] + ' / ' + match[2];
      if ((match = value.match(/^Prestige (\d+) starten\? Coins, Level und Upgrades werden zurückgesetzt\. Runner und Trails bleiben erhalten\.$/i))) return 'Lancer le Prestige ' + match[1] + ' ? Les pièces, niveaux et améliorations seront réinitialisés. Les coureurs et les traînées resteront débloqués.';
      if ((match = value.match(/^PRESTIGE (\d+) erreicht · \+(\d+) Gems\.$/i))) return 'PRESTIGE ' + match[1] + ' ATTEINT · +' + match[2] + ' GEMMES';
      if ((match = value.match(/^(.+)\. Diese Welt ist jetzt für deine Runs verfügbar\.$/i))) return (maps.fr.get(match[1] + '.') || match[1]) + '. Ce monde est désormais disponible pour vos courses.';
      if ((match = value.match(/^DON’T STOP Version (.+) ist bereit\.$/i))) return 'La version ' + match[1] + ' de DON’T STOP est prête.';
      if (value === 'UPDATE INSTALLIERT') return 'MISE À JOUR INSTALLÉE';
      if ((match = value.match(/^UPDATE (\d+\.\d+(?:\.\d+)?(?:[-+][\w.-]+)?)$/i))) return 'MISE À JOUR ' + match[1];
    }
    return undefined;
  }

  const phraseEntries = Object.create(null);
  function isWordChar(character) { return Boolean(character) && /[A-Za-z0-9À-ÖØ-öø-ÿ]/.test(character); }
  function translateKnownPhrases(value, lang) {
    if (!phraseEntries[lang]) {
      phraseEntries[lang] = Array.from(maps[lang].entries())
        .filter(([source, target]) => source.length >= 4 && source !== target)
        .sort((a, b) => b[0].length - a[0].length);
    }
    let result = value;
    const replacements = [];
    for (const [source, target] of phraseEntries[lang]) {
      let cursor = 0;
      let output = '';
      let changed = false;
      let index = result.indexOf(source, cursor);
      const wordStart = isWordChar(source[0]);
      const wordEnd = isWordChar(source[source.length - 1]);
      while (index !== -1) {
        const before = index > 0 ? result[index - 1] : '';
        const after = result[index + source.length] || '';
        if ((!wordStart || !isWordChar(before)) && (!wordEnd || !isWordChar(after))) {
          output += result.slice(cursor, index) + '\uE000' + replacements.length + '\uE001';
          replacements.push(target);
          cursor = index + source.length;
          changed = true;
          index = result.indexOf(source, cursor);
        } else {
          index = result.indexOf(source, index + 1);
        }
      }
      if (changed) result = output + result.slice(cursor);
    }
    for (let i = 0; i < replacements.length; i++) result = result.split('\uE000' + i + '\uE001').join(replacements[i]);
    return result;
  }

  function translateValue(raw, lang = language) {
    if (!raw || !raw.trim() || !VALID.has(lang)) return raw;
    const leading = (raw.match(/^\\s*/) || [''])[0];
    const trailing = (raw.match(/\\s*$/) || [''])[0];
    const core = raw.slice(leading.length, raw.length - trailing.length);
    const exact = maps[lang].get(core);
    if (exact !== undefined) return leading + exact + trailing;
    const dynamic = dynamicTranslate(core, lang);
    const translated = dynamic !== undefined
      ? translateKnownPhrases(dynamic, lang)
      : translateKnownPhrases(core, lang);
    return leading + translated + trailing;
  }
  function translateNode(node) {
    if (!node || node.nodeType !== Node.TEXT_NODE) return;
    if (node.parentElement?.closest?.('[data-i18n-skip]')) return;
    const current = node.nodeValue ?? '';
    const previous = originalText.get(node);
    // When game code reuses a text node, treat the changed text as fresh source.
    const source = !previous ? current : current === previous.rendered ? previous.source : current;
    const translated = translateValue(source);
    if (current !== translated) node.nodeValue = translated;
    originalText.set(node, { source, rendered: translated });
  }
  function translateAttributes(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE) return;
    if (element.closest?.('[data-i18n-skip]')) return;
    const names = ['aria-label', 'placeholder', 'title', 'alt'];
    if (element.tagName === 'META' && element.name === 'description') names.push('content');
    let originals = originalAttributes.get(element);
    if (!originals) { originals = {}; originalAttributes.set(element, originals); }
    for (const name of names) {
      if (!element.hasAttribute(name)) continue;
      const current = element.getAttribute(name);
      const previous = originals[name];
      const source = !previous ? current : current === previous.rendered ? previous.source : current;
      const translated = translateValue(source);
      if (current !== translated) element.setAttribute(name, translated);
      originals[name] = { source, rendered: translated };
    }
  }
  function translateTree(root) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) { translateNode(root); return; }
    if (root.nodeType === Node.ELEMENT_NODE) translateAttributes(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) translateNode(node);
    if (root.nodeType === Node.ELEMENT_NODE) {
      for (const el of root.querySelectorAll('[aria-label],[placeholder],[title],[alt],meta[name="description"]')) translateAttributes(el);
    }
  }

  function updateLanguageButtons() {
    document.querySelectorAll('[data-language]').forEach(button => {
      const active = button.getAttribute('data-language') === language;
      button.classList.toggle('selected', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const output = document.getElementById('currentLanguage');
    if (output) output.textContent = language === 'en' ? 'English' : language === 'de' ? 'Deutsch' : 'Français';
    const note = document.getElementById('languageSavedNote');
    if (note) note.textContent = translateValue('Your choice is saved automatically on this device.');
  }

  function setLanguage(next) {
    if (!VALID.has(next)) return;
    language = next;
    try { localStorage.setItem(STORAGE_KEY, next); } catch {}
    try {
      const current = window.DontStopSave?.read?.() || {};
      window.DontStopSave?.set?.({ settings: { ...(current.settings || {}), language: next, languageCustom: true } });
    } catch {}
    document.documentElement.lang = LOCALE[next];
    translateTree(document.documentElement);
    updateLanguageButtons();
    window.dispatchEvent(new CustomEvent('dontstop:languagechange', { detail: { language: next } }));
  }

  function observe() {
    if (!document.body || window.__dontStopI18nObserver) return;
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'characterData') translateNode(record.target);
        else {
          record.addedNodes.forEach(node => translateTree(node));
          if (record.type === 'attributes') translateAttributes(record.target);
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label','placeholder','title','alt','content'] });
    window.__dontStopI18nObserver = observer;
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-language]');
    if (button) setLanguage(button.getAttribute('data-language'));
  });

  window.DontStopI18n = {
    get language() { return language; },
    setLanguage,
    translate: value => translateValue(String(value ?? '')),
    formatNumber: value => Math.max(0, Math.floor(Number(value) || 0)).toLocaleString(LOCALE[language]),
    translateTree
  };

  document.documentElement.lang = LOCALE[language];
  observe();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { translateTree(document.body); updateLanguageButtons(); }, { once: true });
  } else {
    translateTree(document.body);
    updateLanguageButtons();
  }
})();