
// soundManager.js
export class SoundManager {
    constructor() {
        this.sounds = {};
        this.effects = {};   // efeitos sonoros por campeão
        this.volume = 0.5;        // volume master
        this.effectsVolume = 0.5; // volume efeitos + vozes
        this.musicVolume = 0.7;   // volume música
        this.enabled = true;

        // 🎭 Mapa de caminhos dos temas — NÃO cria Audio ainda
        this._heroThemePaths = {
            captainamerica:  './sounds/heroes/captainamerica_theme.mp3',
            thor:            './sounds/heroes/thor_theme.mp3',
            ironman:         './sounds/heroes/ironman_theme.mp3',
            hawkeye:         './sounds/heroes/hawkeye_theme.mp3',
            loki:            './sounds/heroes/loki_theme.mp3',
            ultron:          './sounds/heroes/ultron_theme.mp3',
            emmafrost:       './sounds/heroes/emmafrost_theme.mp3',
            usagent:         './sounds/heroes/usagent_theme.mp3',
            noturno:         './sounds/heroes/noturno_theme.mp3',
            wanda:           './sounds/heroes/wanda_theme.mp3',
            captainmarvel:   './sounds/heroes/captainmarvel_theme2.mp3',
            redhulk:         './sounds/heroes/redhulk_theme.mp3',
            infinityultron:  './sounds/heroes/infinityultron_theme.mp3',
            karolinadean:    './sounds/heroes/karolinadean_theme.mp3',
            gambit:          './sounds/heroes/gambit_theme.mp3',
            jeangrey:        './sounds/heroes/jeangrey_theme.mp3',
            nickfury:        './sounds/heroes/nick_fury_theme.mp3',
            invisiblewoman:  './sounds/heroes/invisiblewoman_theme.mp3',
            tochahumana:     './sounds/heroes/tochahumana_theme.mp3',
            blackwidow:      './sounds/heroes/blackwidow_theme.mp3',
            gwenpool:        './sounds/heroes/gwenpool_theme.mp3',
            herbie:          './sounds/heroes/herbie_theme.mp3',
            baronzemo:       './sounds/heroes/baronzemo_theme.mp3',
            betaraybill:     './sounds/heroes/bill_theme.mp3',
            heimdall:        './sounds/heroes/heimdall_theme.mp3',
            magneto:         './sounds/heroes/magneto_theme.mp3',
            pantera:         './sounds/heroes/panteranegra_theme.mp3',
        };

        // Tema atualmente carregado (apenas 1 por vez)
        this._activeHeroTheme = null;
        this._activeHeroThemeKey = null;

        this.loadSounds();
        this.loadEffects();
    }

    /**
     * 🎵 Carrega todos os sons das habilidades
     */
    loadSounds() {

        // 🎵 MENU PRINCIPAL
        this.sounds.menu = {
            heroSelect: this.createSound('./sounds/menu/hero_select.mp3'),
            mainTheme:  this.createSound('./sounds/menu/main_theme.mp3'),
            heroHover:  this.createSound('./sounds/menu/hero_hover.mp3'),
            hallOpen:   this.createSound('./sounds/menu/hall_open.mp3')
        };

        // 🛡️ CAPTAIN AMERICA
        this.sounds.captainamerica = {
            ability1: this.createSound('./sounds/captainamerica/assemble.mp3'),
            ability2: this.createSound('./sounds/captainamerica/left_wing.mp3'),
        };

        // ⚡ THOR
        this.sounds.thor = {
            ability1:     this.createSound('./sounds/thor/lightning_strike.mp3'),
            ability2:     this.createSound('./sounds/thor/mjolnir_throw.mp3'),
            ultimate:     this.createSound('./sounds/thor/thunder_storm.mp3'),
            thunderKill:  this.createSound('./sounds/thor/thunder_kill.mp3'),
            mjolnirCombo: this.createSound('./sounds/thor/mjolnir_combo.mp3')
        };

        // 🔴 IRON MAN
        this.sounds.ironman = {
            ability1:     this.createSound('./sounds/ironman/Hall_of_Armors.mp3'),
            ability2:     this.createSound('./sounds/ironman/unibeam.mp3'),
            ultimate:     this.createSound('./sounds/ironman/flight_mode.mp3'),
            unibeamCombo: this.createSound('./sounds/ironman/unibeam_combo.mp3')
        };

        // 🏹 HAWKEYE
        this.sounds.hawkeye = {
            ability1: this.createSound('./sounds/hawkeye/special_arrow.mp3'),
            ability2: this.createSound('./sounds/hawkeye/arrow_storm.mp3'),
            ability3: this.createSound('./sounds/hawkeye/kate_bishop.mp3')
        };

        // 🔮 LOKI
        this.sounds.loki = {
            ability1: this.createSound('./sounds/loki/illusion.mp3'),
            ability2: this.createSound('./sounds/loki/split_attack.mp3'),
            teamup:   this.createSound('./sounds/loki/asgard_blessing.mp3')
        };

        // 🤖 ULTRON
        this.sounds.ultron = {
            ability1: this.createSound('./sounds/ultron/kamikaze.mp3'),
            ability2: this.createSound('./sounds/ultron/infecção.mp3'),
            ability3: this.createSound('./sounds/ultron/autoreparier.mp3'),
            ability5: this.createSound('./sounds/ultron/comander.mp3'),
            ultimate: this.createSound('./sounds/ultron/reconstruction.mp3')
        };

        // 💎 EMMA FROST
        this.sounds.emmafrost = {
            ability1: this.createSound('./sounds/emmafrost/diamond_form.mp3'),
            ability2: this.createSound('./sounds/emmafrost/Juízo_de_Diamante.mp3'),
            ability3:   this.createSound('./sounds/emmafrost/mind_control.mp3')
        };

        // 🔫 US AGENT
        this.sounds.usagent = {
            ability1: this.createSound('./sounds/usagent/charged_shield.mp3'),
            ability2: this.createSound('./sounds/usagent/defensive_stance.mp3'),
            ability3: this.createSound('./sounds/usagent/combat_call.mp3')
        };

        // 🌀 NOTURNO
        this.sounds.noturno = {
            ability1: this.createSound('./sounds/noturno/habilidade1.mp3'),
            ability2: this.createSound('./sounds/noturno/habilidade2.mp3'),
            ability3: this.createSound('./sounds/noturno/habilidade3.mp3'),
            ability5: this.createSound('./sounds/noturno/comandonoturno.mp3'),
        };

        // 🔮 WANDA
        this.sounds.wanda = {
            ability1: this.createSound('./sounds/wanda/chaos_magic.mp3'),
            ability2: this.createSound('./sounds/wanda/hex_zone.mp3'),
            ability3: this.createSound('./sounds/wanda/reality_warp.mp3'),
            teamup:   this.createSound('./sounds/wanda/chaos_control.mp3')
        };

        // ⭐ CAPTAIN MARVEL
        this.sounds.captainmarvel = {
            ability1: this.createSound('./sounds/captainmarvel/photon_blast.mp3'),
            ability2: this.createSound('./sounds/captainmarvel/binary_mode.mp3'),
            ultimate: this.createSound('./sounds/captainmarvel/orbital_strike.mp3')
        };

        // 💪 RED HULK
        this.sounds.redhulk = {
            ability1: this.createSound('./sounds/redhulk/ground_slam.mp3'),
            ability2: this.createSound('./sounds/redhulk/rage_mode.mp3'),
            ultimate: this.createSound('./sounds/redhulk/nuclear_punch.mp3')
        };

        // 🌌 INFINITY ULTRON
        this.sounds.infinityultron = {
            ability1: this.createSound('./sounds/infinityultron/joiadopoder.mp3'),
            ability2: this.createSound('./sounds/infinityultron/joiadotempo.mp3'),
            ability3: this.createSound('./sounds/infinityultron/joia_realidade.mp3'),
            ability4: this.createSound('./sounds/infinityultron/reality_barrier.mp3'),
            ability5: this.createSound('./sounds/infinityultron/infinity_comando.mp3'),
            passive:  this.createSound('./sounds/infinityultron/entropy_pulse.mp3')
        };

        // ⭐ KAROLINA DEAN
        this.sounds.karolinadean = {
            ability1: this.createSound('./sounds/karolinadean/light_flight.mp3'),
            ability2: this.createSound('./sounds/karolinadean/solar_shield.mp3'),
            ability3: this.createSound('./sounds/karolinadean/supernova.mp3'),
            ultimate: this.createSound('./sounds/karolinadean/stellar_burst.mp3')
        };

        // 🃏 GAMBIT
        this.sounds.gambit = {
            ability1:  this.createSound('./sounds/gambit/cajun_attack.mp3'),
            ability2:  this.createSound('./sounds/gambit/healing_hearts.mp3'),
            ability3:  this.createSound('./sounds/gambit/sword_break.mp3'),
            cardThrow: this.createSound('./sounds/gambit/card_throw.mp3')
        };

        // 🔥 JEAN GREY
        this.sounds.jeangrey = {
            ability1: this.createSound('./sounds/jeangrey/telekinetic_barrage.mp3'),
            ability2: this.createSound('./sounds/jeangrey/telepathic_illusion.mp3'),
            ability3: this.createSound('./sounds/jeangrey/phoenix_rebirth.mp3'),
            teamup:   this.createSound('./sounds/jeangrey/psychic_link.mp3')
        };

        // 🕵️ NICK FURY
        this.sounds.nickfury = {
            ability1: this.createSound('./sounds/nickfury/quinjets.mp3'),
            ability2: this.createSound('./sounds/nickfury/agentes.mp3'),
            ability3: this.createSound('./sounds/nickfury/ataqueorbital.mp3'),
            ability5: this.createSound('./sounds/nickfury/comandonick.mp3'),
        };

        // 🧪 BARON ZEMO
        this.sounds.baronzemo = {
            ability1: this.createSound('./sounds/baronzemo/soldados.mp3'),
            ability2: this.createSound('./sounds/baronzemo/mestresdomal.mp3'),
            ability3: this.createSound('./sounds/baronzemo/ordemfantasma.mp3'),
            ability5: this.createSound('./sounds/baronzemo/Comandozemo.mp3'),
        };

        // 🧲 MAGNETO
        this.sounds.magneto = {
            ability1: this.createSound('./sounds/magneto/habilidade 1.mp3'),
            ability2: this.createSound('./sounds/magneto/left_wing.mp3'),
        };

        // 🎙️ VOZES DOS HERÓIS (Hall de Heróis)
        this.sounds.voices = {
            ironman:        this.createSound('./sounds/voices/ironman_voice.mp3'),
            thor:           this.createSound('./sounds/voices/thor_voice.mp3'),
            captainamerica: this.createSound('./sounds/voices/captainamerica_voice.mp3'),
            loki:           this.createSound('./sounds/voices/loki_voice.mp3'),
            ultron:         this.createSound('./sounds/voices/ultron_voice.mp3'),
            hawkeye:        this.createSound('./sounds/voices/hawkeye_voice.mp3'),
            wanda:          this.createSound('./sounds/voices/wanda_voice.mp3'),
            captainmarvel:  this.createSound('./sounds/voices/captainmarvel_voice.mp3'),
            redhulk:        this.createSound('./sounds/voices/redhulk_voice.mp3'),
            infinityultron: this.createSound('./sounds/voices/infinityultron_voice.mp3'),
            karolinadean:   this.createSound('./sounds/voices/karolinadean_voice.mp3'),
            gambit:         this.createSound('./sounds/voices/gambit_voice.mp3'),
            jeangrey:       this.createSound('./sounds/voices/jeangrey_voice.mp3'),
            nickfury:       this.createSound('./sounds/voices/nickfury_voice.mp3'),
            emmafrost:      this.createSound('./sounds/voices/emmafrost_voice.mp3'),
            usagent:        this.createSound('./sounds/voices/usagent_voice.mp3'),
            noturno:        this.createSound('./sounds/voices/noturno_voice.mp3'),
            baronzemo:      this.createSound('./sounds/voices/baronzemo_voice.mp3'),
            betaraybill:    this.createSound('./sounds/voices/betaraybill_voice.mp3'),
            gwenpool:       this.createSound('./sounds/voices/gwenpool_voice.mp3'),
            herbie:         this.createSound('./sounds/voices/herbie_voice.mp3'),
            magneto:        this.createSound('./sounds/voices/magneto_voice.mp3'),
            heimdall:       this.createSound('./sounds/voices/heimdall_voice.mp3'),
            invisiblewoman: this.createSound('./sounds/voices/invisiblewoman_voice.mp3'),
            tochahumana:    this.createSound('./sounds/voices/tochahumana_voice.mp3'),
        };

        console.log('🎵 Sistema de Sons Carregado');
    }

    /**
     * 💥 Efeitos sonoros das habilidades (separados das falas)
     * Pasta: ./sounds/Efeitos sonoros/<campeão>/
     * Arquivo que ainda não existe é ignorado, sem quebrar o jogo.
     */
    loadEffects() {
        const base = './sounds/Efeitos sonoros';

        this.effects.captainamerica = {
            ability1: this.createSound(`${base}/captainamerica/assemble.mp3`),
            ability2: this.createSound(`${base}/captainamerica/left_wing.mp3`),
        };

        this.effects.thor = {
            ability1:     this.createSound(`${base}/thor/lightning_strike.mp3`),
            ability2:     this.createSound(`${base}/thor/mjolnir_throw.mp3`),
            ultimate:     this.createSound(`${base}/thor/thunder_storm.mp3`),
            thunderKill:  this.createSound(`${base}/thor/thunder_kill.mp3`),
            mjolnirCombo: this.createSound(`${base}/thor/mjolnir_combo.mp3`),
        };

        this.effects.ironman = {
            repulsor:      this.createSound(`${base}/ironman/repulsor.mp3`),
            unibeam:       this.createSound(`${base}/ironman/unibeam.mp3`),
            flight:        this.createSound(`${base}/ironman/flight_mode.mp3`),
            missileLaunch: this.createSound(`${base}/ironman/missile_launch.mp3`),
            missileHit:    this.createSound(`${base}/ironman/missile_hit.mp3`),
            patrol:        this.createSound(`${base}/ironman/patrol.mp3`),
        };

        this.effects.hawkeye = {
            ability1: this.createSound(`${base}/hawkeye/special_arrow.mp3`),
            ability2: this.createSound(`${base}/hawkeye/arrow_storm.mp3`),
            ability3: this.createSound(`${base}/hawkeye/kate_bishop.mp3`),
        };

        this.effects.loki = {
            ability1: this.createSound(`${base}/loki/illusion.mp3`),
            ability2: this.createSound(`${base}/loki/split_attack.mp3`),
            teamup:   this.createSound(`${base}/loki/asgard_blessing.mp3`),
        };

        this.effects.ultron = {
            ability1: this.createSound(`${base}/ultron/kamikaze.mp3`),
            ability2: this.createSound(`${base}/ultron/infecção.mp3`),
            ability3: this.createSound(`${base}/ultron/autoreparier.mp3`),
            ability5: this.createSound(`${base}/ultron/comander.mp3`),
            ultimate: this.createSound(`${base}/ultron/reconstruction.mp3`),
        };

        this.effects.emmafrost = {
            ability1: this.createSound(`${base}/emmafrost/diamond_form.mp3`),
            ability2: this.createSound(`${base}/emmafrost/Juízo_de_Diamante.mp3`),
            ability3: this.createSound(`${base}/emmafrost/mind_control.mp3`),
        };

        this.effects.usagent = {
            ability1: this.createSound(`${base}/usagent/charged_shield.mp3`),
            ability2: this.createSound(`${base}/usagent/defensive_stance.mp3`),
            ability3: this.createSound(`${base}/usagent/combat_call.mp3`),
        };

        this.effects.noturno = {
            ability1: this.createSound(`${base}/noturno/habilidade1.mp3`),
            ability2: this.createSound(`${base}/noturno/habilidade2.mp3`),
            ability3: this.createSound(`${base}/noturno/habilidade3.mp3`),
            ability5: this.createSound(`${base}/noturno/comandonoturno.mp3`),
        };

        this.effects.wanda = {
            ability1: this.createSound(`${base}/wanda/chaos_magic.mp3`),
            ability2: this.createSound(`${base}/wanda/hex_zone.mp3`),
            ability3: this.createSound(`${base}/wanda/reality_warp.mp3`),
            teamup:   this.createSound(`${base}/wanda/chaos_control.mp3`),
        };

        this.effects.captainmarvel = {
            ability1: this.createSound(`${base}/captainmarvel/photon_blast.mp3`),
            ability2: this.createSound(`${base}/captainmarvel/binary_mode.mp3`),
            ultimate: this.createSound(`${base}/captainmarvel/orbital_strike.mp3`),
        };

        this.effects.redhulk = {
            ability1: this.createSound(`${base}/redhulk/ground_slam.mp3`),
            ability2: this.createSound(`${base}/redhulk/rage_mode.mp3`),
            ultimate: this.createSound(`${base}/redhulk/nuclear_punch.mp3`),
        };

        this.effects.infinityultron = {
            ability1: this.createSound(`${base}/infinityultron/joiadopoder.mp3`),
            ability2: this.createSound(`${base}/infinityultron/joiadotempo.mp3`),
            ability3: this.createSound(`${base}/infinityultron/joia_realidade.mp3`),
            ability4: this.createSound(`${base}/infinityultron/reality_barrier.mp3`),
            ability5: this.createSound(`${base}/infinityultron/infinity_comando.mp3`),
            passive:  this.createSound(`${base}/infinityultron/entropy_pulse.mp3`),
        };

        this.effects.karolinadean = {
            ability1: this.createSound(`${base}/karolinadean/light_flight.mp3`),
            ability2: this.createSound(`${base}/karolinadean/solar_shield.mp3`),
            ability3: this.createSound(`${base}/karolinadean/supernova.mp3`),
            ultimate: this.createSound(`${base}/karolinadean/stellar_burst.mp3`),
        };

        this.effects.gambit = {
            ability1:  this.createSound(`${base}/gambit/cajun_attack.mp3`),
            ability2:  this.createSound(`${base}/gambit/healing_hearts.mp3`),
            ability3:  this.createSound(`${base}/gambit/sword_break.mp3`),
            cardThrow: this.createSound(`${base}/gambit/card_throw.mp3`),
        };

        this.effects.jeangrey = {
            ability1: this.createSound(`${base}/jeangrey/telekinetic_barrage.mp3`),
            ability2: this.createSound(`${base}/jeangrey/telepathic_illusion.mp3`),
            ability3: this.createSound(`${base}/jeangrey/phoenix_rebirth.mp3`),
            teamup:   this.createSound(`${base}/jeangrey/psychic_link.mp3`),
        };

        this.effects.nickfury = {
            ability1: this.createSound(`${base}/nickfury/quinjets.mp3`),
            ability2: this.createSound(`${base}/nickfury/agentes.mp3`),
            ability3: this.createSound(`${base}/nickfury/ataqueorbital.mp3`),
            ability5: this.createSound(`${base}/nickfury/comandonick.mp3`),
        };

        this.effects.baronzemo = {
            ability1: this.createSound(`${base}/baronzemo/soldados.mp3`),
            ability2: this.createSound(`${base}/baronzemo/mestresdomal.mp3`),
            ability3: this.createSound(`${base}/baronzemo/ordemfantasma.mp3`),
            ability5: this.createSound(`${base}/baronzemo/Comandozemo.mp3`),
        };

        this.effects.magneto = {
            ability1: this.createSound(`${base}/magneto/habilidade 1.mp3`),
            ability2: this.createSound(`${base}/magneto/left_wing.mp3`),
        };

        this.effects.betaraybill = {
            ability1: this.createSound(`${base}/betaraybill/ability1.mp3`),
            ability2: this.createSound(`${base}/betaraybill/ability2.mp3`),
            ability3: this.createSound(`${base}/betaraybill/ability3.mp3`),
        };

        this.effects.blackwidow = {
            ability1: this.createSound(`${base}/blackwidow/ability1.mp3`),
            ability2: this.createSound(`${base}/blackwidow/ability2.mp3`),
            ability3: this.createSound(`${base}/blackwidow/ability3.mp3`),
        };

        this.effects.invisiblewoman = {
            ability1: this.createSound(`${base}/invisiblewoman/ability1.mp3`),
            ability2: this.createSound(`${base}/invisiblewoman/ability2.mp3`),
            ability3: this.createSound(`${base}/invisiblewoman/ability3.mp3`),
        };

        this.effects.tochahumana = {
            ability1: this.createSound(`${base}/tochahumana/ability1.mp3`),
            ability2: this.createSound(`${base}/tochahumana/ability2.mp3`),
            ability3: this.createSound(`${base}/tochahumana/ability3.mp3`),
        };

        this.effects.herbie = {
            ability1: this.createSound(`${base}/herbie/ability1.mp3`),
            ability2: this.createSound(`${base}/herbie/ability2.mp3`),
            ability3: this.createSound(`${base}/herbie/ability3.mp3`),
        };

        this.effects.heimdall = {
            ability1: this.createSound(`${base}/heimdall/ability1.mp3`),
            ability2: this.createSound(`${base}/heimdall/ability2.mp3`),
            ability3: this.createSound(`${base}/heimdall/ability3.mp3`),
        };

        this.effects.gwenpool = {
            ability1: this.createSound(`${base}/gwenpool/ability1.mp3`),
            ability2: this.createSound(`${base}/gwenpool/ability2.mp3`),
            ability3: this.createSound(`${base}/gwenpool/ability3.mp3`),
        };

        this.effects.pantera = {
            ability1: this.createSound(`${base}/pantera/ability1.mp3`),
            ability2: this.createSound(`${base}/pantera/ability2.mp3`),
            ability3: this.createSound(`${base}/pantera/ability3.mp3`),
        };
    }

    /**
     * 💥 Toca um efeito sonoro (junto com a fala, sem interrompê-la)
     */
    playEffect(championType, effectName, volumeScale = 1) {
        if (!this.enabled) return;

        const sound = this.effects[championType]?.[effectName];
        if (!sound || sound.hasError) return;

        sound.currentTime = 0;
        sound.volume = this.effectsVolume * volumeScale;
        sound.play()?.catch(() => {});
    }

    /**
     * 🔊 Cria um objeto de áudio
     */
    createSound(path) {
        try {
            const audio = new Audio(path);
            audio.volume = this.volume;
            audio.preload = 'none';

            audio.addEventListener('error', () => {
                audio.hasError = true;
            });

            return audio;
        } catch (error) {
            console.warn(`⚠️ Erro ao criar som: ${path}`, error);
            return null;
        }
    }

    /**
     * 🎭 Toca o tema do herói — lazy loading: só cria o Audio quando necessário
     */
    playHeroTheme(heroType) {
        if (!this.enabled) return;

        // Para o tema anterior
        this.stopHeroThemes();

        // Se já temos o tema desse herói carregado, reutiliza
        if (this._activeHeroThemeKey === heroType && this._activeHeroTheme) {
            this._playLoadedTheme(this._activeHeroTheme, heroType);
            return;
        }

        const path = this._heroThemePaths[heroType];
        if (!path) {
            console.warn(`⚠️ Tema não encontrado para: ${heroType}`);
            return;
        }

        // Descarta tema anterior da memória
        if (this._activeHeroTheme) {
            this._activeHeroTheme.src = '';
            this._activeHeroTheme = null;
        }

        // Cria o Audio só agora (1 instância por vez)
        const theme = new Audio(path);
        theme.volume = this.musicVolume * 0.9;
        theme.preload = 'auto';
        theme.loop = false;

        theme.addEventListener('error', () => {
            theme.hasError = true;
            console.warn(`⚠️ Tema não encontrado: ${path}`);
        });

        this._activeHeroTheme = theme;
        this._activeHeroThemeKey = heroType;

        this._playLoadedTheme(theme, heroType);
    }

    /**
     * @private Dispara a reprodução de um tema já instanciado
     */
    _playLoadedTheme(theme, heroType) {
        try {
            theme.currentTime = 0;
            const playPromise = theme.play();
            if (playPromise !== undefined) {
                playPromise
                    .then(() => console.log(`🎭 Tema de ${heroType} tocando`))
                    .catch(err => console.warn(`⚠️ Erro ao tocar tema do herói:`, err));
            }
        } catch (error) {
            console.warn(`⚠️ Erro ao executar tema do herói:`, error);
        }
    }

    /**
     * ⏸️ Para o tema de herói ativo
     */
    stopHeroThemes() {
        if (this._activeHeroTheme && !this._activeHeroTheme.paused) {
            this._activeHeroTheme.pause();
            this._activeHeroTheme.currentTime = 0;
        }
    }

    /**
     * 🎙️ Toca a voz do herói no Hall de Heróis
     */
    playHeroVoice(heroKey) {
    if (!this.enabled) return;

    // 🔇 Para TODOS os outros sons (efeitos, temas, música)
    this.stopAll();

    const voice = this.sounds.voices?.[heroKey];
    if (!voice || voice.hasError) {
        console.warn(`⚠️ Voz não encontrada para: ${heroKey}`);
        return;
    }

    try {
        voice.currentTime = 0;
        voice.volume = this.effectsVolume;
        const p = voice.play();
        if (p !== undefined) {
            p.then(() => console.log(`🎙️ Voz de ${heroKey} tocando`))
             .catch(err => console.warn(`⚠️ Erro ao tocar voz:`, err));
        }
        this._activeVoice = voice;
    } catch (e) {
        console.warn(`⚠️ Erro ao executar voz:`, e);
    }
}

/**
 * 🔇 Para a voz ativa do herói
 */
stopHeroVoice() {
    if (this._activeVoice) {
        this._activeVoice.pause();
        this._activeVoice.currentTime = 0;
        this._activeVoice = null;
    }
}

    /**
     * ⏸️ Para som de tema do hall de heróis
     */
    stopHallSound() {
        const sound = this.sounds.menu?.hallOpen;
        if (sound && !sound.paused) {
            sound.pause();
            sound.currentTime = 0;
            console.log('🔇 Som do Hall parado');
        }
    }

    /**
     * 🎵 Toca música do menu principal (em loop)
     */
    playMainTheme() {
        if (!this.enabled) return;

        const mainTheme = this.sounds.menu?.mainTheme;
        if (mainTheme && !mainTheme.hasError) {
            try {
                mainTheme.currentTime = 0;
                mainTheme.volume = this.musicVolume * 0.3;
                mainTheme.loop = true;

                mainTheme.play()
                    .then(() => console.log('🎵 Música do menu principal iniciada'))
                    .catch(err => console.warn('⚠️ Erro ao tocar tema principal:', err));
            } catch (error) {
                console.warn('⚠️ Erro ao executar tema principal:', error);
            }
        }
    }

    /**
     * ⏹️ Para música do menu principal
     */
    stopMainTheme() {
        const mainTheme = this.sounds.menu?.mainTheme;
        if (mainTheme && !mainTheme.paused) {
            mainTheme.pause();
            mainTheme.currentTime = 0;
        }
    }

    /**
     * ▶️ Toca o som de uma habilidade
     */
    playAbilitySound(championType, abilityNumber) {
        if (!this.enabled) return;

        // Iron Man dispara os efeitos no momento da ação (champions.js)
        if (championType !== 'ironman') {
            const effectKey = abilityNumber === 4 ? 'teamup'
                : abilityNumber === 'ultimate' ? 'ultimate'
                : `ability${abilityNumber}`;
            this.playEffect(championType, effectKey);
        }

        const championSounds = this.sounds[championType];
        if (!championSounds) {
            console.log(`ℹ️ ${championType}: Sem sons configurados`);
            return;
        }

        let soundKey;
        switch (abilityNumber) {
            case 1:          soundKey = 'ability1'; break;
            case 2:          soundKey = 'ability2'; break;
            case 3:          soundKey = 'ability3'; break;
            case 4:          soundKey = 'teamup';   break;
            case 'ultimate': soundKey = 'ultimate'; break;
            default:         soundKey = `ability${abilityNumber}`;
        }

        const sound = championSounds[soundKey];

        if (sound) {
            try {
                sound.currentTime = 0;
                sound.volume = this.effectsVolume;

                const playPromise = sound.play();
                if (playPromise !== undefined) {
                    playPromise
                        .then(() => console.log(`🔊 ${championType} - Habilidade ${abilityNumber}`))
                        .catch(error => console.warn(`⚠️ Erro ao tocar som:`, error));
                }
            } catch (error) {
                console.warn(`⚠️ Erro ao executar som:`, error);
            }
        } else {
            console.log(`ℹ️ ${championType}: Sem som para habilidade ${abilityNumber}`);
        }
    }

    /**
     * 🔊 Toca um som especial (efeitos, eventos)
     */
    playSpecialSound(championType, soundName) {
        if (!this.enabled) return;

        const championSounds = this.sounds[championType];
        if (!championSounds) return;

        const sound = championSounds[soundName];
        if (sound) {
            try {
                sound.currentTime = 0;
                sound.volume = (soundName === 'hallOpen')
                    ? this.musicVolume * 0.3
                    : this.effectsVolume;
                sound.play().catch(err => console.warn('⚠️ Erro ao tocar som especial:', err));
            } catch (error) {
                console.warn('⚠️ Erro ao executar som especial:', error);
            }
        }
    }

    /**
     * 🔊 Volume MASTER — ajusta tudo proporcionalmente
     */
    setVolume(value) {
        this.volume = Math.max(0, Math.min(1, value));
        this.effectsVolume = this.volume;
        this.musicVolume   = this.volume;
        this._applyAllVolumes();
    }

    /**
     * 🔊 Volume apenas de efeitos + vozes (habilidades)
     */
    setEffectsVolume(value) {
        this.effectsVolume = Math.max(0, Math.min(1, value));
        this._applyAllVolumes();
    }

    /**
     * 🎵 Volume apenas da música
     */
    setMusicVolume(value) {
        this.musicVolume = Math.max(0, Math.min(1, value));
        this._applyAllVolumes();
    }

    /**
     * 🔧 Aplica volumes em todos os sons conforme categoria
     */
    _applyAllVolumes() {
        const MUSIC_CATEGORIES = new Set(['menu']);
        const MUSIC_MULTIPLIER = 0.3;

        Object.entries(this.sounds).forEach(([category, sounds]) => {
            if (!sounds || typeof sounds !== 'object') return;

            const isMusic = MUSIC_CATEGORIES.has(category);

            Object.entries(sounds).forEach(([name, sound]) => {
                if (!sound || sound.hasError) return;

                if (isMusic) {
                    const mult = (name === 'mainTheme' || name === 'hallOpen') ? MUSIC_MULTIPLIER : 1;
                    sound.volume = this.musicVolume * mult;
                } else {
                    sound.volume = this.effectsVolume;
                }
            });
        });

        Object.values(this.effects).forEach(group => {
            Object.values(group).forEach(sound => {
                if (sound && !sound.hasError) sound.volume = this.effectsVolume;
            });
        });

        // Tema de herói ativo
        if (this._activeHeroTheme) {
            this._activeHeroTheme.volume = this.musicVolume * 0.9;
        }

        // Boss music
        if (this.currentAudio) {
            this.currentAudio.volume = this.musicVolume;
        }
    }

    /**
     * 🎵 Toca música de boss
     */
    playBossMusic() {
        if (this.currentAudio) {
            this.currentAudio.pause();
        }

        const bossMusic = new Audio('./sounds/boss_theme.mp3');
        bossMusic.loop = true;
        bossMusic.volume = this.musicVolume;

        bossMusic.play()
            .then(() => {
                this.currentAudio = bossMusic;
                console.log('🎵 Música de Boss iniciada');
            })
            .catch(err => console.warn('⚠️ Erro ao tocar música de boss:', err));
    }

    resumeNormalMusic() {
        this.play?.();
    }

    /**
     * 🔇 Liga/Desliga sons
     */
    toggleSound(enabled) {
        this.enabled = enabled;
        console.log(`🔊 Sons: ${enabled ? 'ATIVADOS' : 'DESATIVADOS'}`);
    }

    /**
     * ⏸️ Para todos os sons
     */
    stopAll() {
        Object.values(this.sounds).forEach(championSounds => {
            if (typeof championSounds === 'object') {
                Object.values(championSounds).forEach(sound => {
                    if (sound && sound.pause) {
                        sound.pause();
                        sound.currentTime = 0;
                    }
                });
            }
        });

        Object.values(this.effects).forEach(group => {
            Object.values(group).forEach(sound => {
                if (sound) {
                    sound.pause();
                    sound.currentTime = 0;
                }
            });
        });

        this.stopHeroThemes();
        this.stopMainTheme();
    }
}

// 🌐 Exporta para uso global
window.SoundManager = SoundManager;