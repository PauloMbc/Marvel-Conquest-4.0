// big_bad.js - Sistema de Boss Battles

export class BigBad {

constructor(bossType, gameManager) {
    this.gameManager = gameManager;
    this.type = bossType;

    const data = BigBad.bossData[bossType];

    if (!data) {
        console.error(`❌ Boss type "${bossType}" não encontrado!`);
        return;
    }

    // Informações básicas
    this.id = `boss-${Date.now()}`;
    this.name = data.name;
    this.hp = data.maxHp;
    this.maxHp = data.maxHp;

    // Posição (lado esquerdo)
    const canvas = gameManager.canvas;
    this.x = 100;
    this.y = canvas.height / 2 - 50;
    this.width = 100;
    this.height = 100;

    this.radius = 50;
    this.isEnemy = true;
    this.isBoss = true;

    // Imagem
    this.image = new Image();
    this.image.src = data.imagePath;
    this.image.onerror = () => { this.image.isFallback = true; };

    // Sistema de Fases
    this.currentPhase = 1;
    this.maxPhases = data.phases.length;
    this.phaseThresholds = data.phaseThresholds;

    // Ataques
    this.attacks = data.attacks;
    this.lastAttackTime = 0;
    this.attackCooldown = data.attackCooldown;
    this.currentAttackIndex = 0;

    // Falas
    this.dialogues = data.dialogues;
    this.lastDialogueTime = 0;
    this.dialogueCooldown = 8000;

    // Estados
    this.isInvulnerable = false;
    this.isEnraged = false;
    this.isDead = false;
    this.hasSpawnedMinions = false;

    // Movimento
    this.moveSpeed = data.moveSpeed || 0;
    this.targetY = this.y;
    this.moveCooldown = 0;

    // Efeitos visuais
    this.glowIntensity = 0;
    this.shakeOffset = { x: 0, y: 0 };

    // 🌐 Camuflagem (Nick Fury)
    this.hasCamouflage = data.hasCamouflage || false;
    this.camoAlpha = 1.0;
    this.camoPhase = 0;
    this.isCamoActive = false;
    this.camoInterval = data.camoInterval || 15000;
    this.camoDuration = data.camoDuration || 5000;
    this.lastCamoTime = Date.now();

    // ── Estado exclusivo Zemo ──
    if (bossType === 'baronzemo') {
        this._zemoMoveMode       = 'patrol';
        this._zemoMoveTarget     = null;
        this._zemoPriorityTarget = null;
        this._zemoPriorityTimer  = 0;
        this._zemoBossActiveMasters = [];
        this._zemoReactCooldown  = 0;
        this._zemoScanTimer      = 0;
        this._zemoAntiMeta       = {};
        this._zemoTacticalLines  = [];
    }

    // ── Estado exclusivo Magneto ──
    if (bossType === 'magneto') {
        this._curtainActive   = false;
        this._curtainEndTime  = 0;
        this._curtainRadius   = 140;
        this._bulwarkRings    = 0;
        this._bulwarkDmgBonus = 0;
        this._bulwarkDmgAcc   = 0;
        this._magnetoFieldRot = 0;
        this._magnetoFieldPulse = 0;
    }

    console.log(`Boss ${this.name} criado!`);
    this.speak(this.dialogues.intro);
}

    // ════════════════════════════════════════════════════════════
    // 💬 FALAS
    // ════════════════════════════════════════════════════════════
    speak(text) {
        if (!text) return;
        this.gameManager.createSpeechBubble(
            this.getCenterX(),
            this.y - 30,
            text,
            4000
        );
        this.lastDialogueTime = Date.now();
    }

    // ════════════════════════════════════════════════════════════
    // 🔄 UPDATE PRINCIPAL
    // ════════════════════════════════════════════════════════════
    update(deltaTime) {
        if (this.isDead) return;

        const data = BigBad.bossData[this.type];

        // ── Camuflagem (Nick Fury) ──
        if (this.hasCamouflage) {
            if (!this.isCamoActive && Date.now() - this.lastCamoTime > this.camoInterval) {
                this.isCamoActive = true;
                this.lastCamoTime = Date.now();
                this.gameManager.effects.push(new this.gameManager.BamfEffect(
                    this.getCenterX(), this.getCenterY(), 'cyan', 600
                ));
                this.speak("Vocês não podem me ver!");
                this.gameManager.showUI('Nick Fury ativou camuflagem!', 'warning');
            }
            if (this.isCamoActive && Date.now() - this.lastCamoTime > this.camoDuration) {
                this.isCamoActive = false;
                this.gameManager.effects.push(new this.gameManager.BamfEffect(
                    this.getCenterX(), this.getCenterY(), 'cyan', 600
                ));
            }
            if (this.isCamoActive) {
                this.camoPhase += deltaTime / 100;
                this.camoAlpha = 0.3 + Math.sin(this.camoPhase) * 0.15;
            } else {
                this.camoAlpha = Math.min(this.camoAlpha + deltaTime / 300, 1.0);
            }
        }

        // ── Fases ──
        const hpPercent = this.hp / this.maxHp;
        const newPhase = this.calculatePhase(hpPercent);
        if (newPhase > this.currentPhase) {
            this.changePhase(newPhase);
        }

        // ── Movimento ──
        if (this.type === 'baronzemo') {
            this._updateZemoMovement(deltaTime);
        } else if (this.moveSpeed > 0) {
            this.moveCooldown -= deltaTime;
            if (this.moveCooldown <= 0) {
                const canvas = this.gameManager.canvas;
                this.targetY = 100 + Math.random() * (canvas.height - 200);
                this.moveCooldown = 3000;
            }
            if (Math.abs(this.y - this.targetY) > 5) {
                const direction = this.targetY > this.y ? 1 : -1;
                this.y += direction * this.moveSpeed * (deltaTime / 1000);
            }
        }

        // ── Ataques ──
        this.lastAttackTime -= deltaTime;
        if (this.lastAttackTime <= 0 && !this.isInvulnerable) {
            this.performAttack();
            this.lastAttackTime = this.attackCooldown;
        }

        // ── IA Reativa Zemo ──
        if (this.type === 'baronzemo') {
            this._updateZemoIntelligence(deltaTime);
            this._updateZemoTacticalLines(deltaTime);
        }

        // ── Magneto: estado ──
        if (this.type === 'magneto') {
            this._updateMagnetoState(deltaTime);
        }

        // ── Falas aleatórias ──
        if (Date.now() - this.lastDialogueTime > this.dialogueCooldown) {
            if (Math.random() < 0.3) {
                const randomDialogue = this.dialogues.combat[
                    Math.floor(Math.random() * this.dialogues.combat.length)
                ];
                this.speak(randomDialogue);
            }
        }

        // ── Efeitos visuais ──
        this.glowIntensity = Math.sin(Date.now() / 300) * 0.3 + 0.7;
        if (this.isEnraged) {
            this.shakeOffset.x = (Math.random() - 0.5) * 6;
            this.shakeOffset.y = (Math.random() - 0.5) * 6;
        } else {
            this.shakeOffset = { x: 0, y: 0 };
        }
    }

    // ════════════════════════════════════════════════════════════
    // 🔢 FASES
    // ════════════════════════════════════════════════════════════
    calculatePhase(hpPercent) {
        for (let i = 0; i < this.phaseThresholds.length; i++) {
            if (hpPercent > this.phaseThresholds[i]) return i + 1;
        }
        return this.maxPhases;
    }

    changePhase(newPhase) {
        console.log(`💀 Boss entrando na fase ${newPhase}!`);
        this.currentPhase = newPhase;
        const data = BigBad.bossData[this.type];
        const phaseData = data.phases[newPhase - 1];

        this.isInvulnerable = true;
        setTimeout(() => { this.isInvulnerable = false; }, 2000);

        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.getCenterX(), this.getCenterY(), 150, 1000, 'rgba(255,255,255,0.9)'
        ));
        this.gameManager.createScreenFlash('white', 0.6, 500);
        this.speak(this.dialogues.phaseChange[newPhase - 1]);

        if (phaseData.attackCooldownMultiplier) {
            this.attackCooldown *= phaseData.attackCooldownMultiplier;
        }
        if (phaseData.enrage) {
            this.isEnraged = true;
            this.gameManager.showUI(`${this.name} está ENFURECIDO! 💢`, 'error');
        }
        if (phaseData.spawnMinions && !this.hasSpawnedMinions) {
            this.spawnMinions(phaseData.minionCount, phaseData.minionType);
            this.hasSpawnedMinions = true;
        }
    }

    // ════════════════════════════════════════════════════════════
    // ⚔️ DISPATCH DE ATAQUES
    // ════════════════════════════════════════════════════════════
    performAttack() {
        const data = BigBad.bossData[this.type];
        const phaseData = data.phases[this.currentPhase - 1];
        const availableAttacks = phaseData.availableAttacks;
        const attackName = availableAttacks[Math.floor(Math.random() * availableAttacks.length)];
        const attackData = this.attacks[attackName];

        switch (attackName) {
            // ── Zemo ──
            case 'psyWarScan':       this.attackPsyWarScan(attackData);       break;
            case 'troopWave':        this.attackTroopWave(attackData);        break;
            case 'markHighValue':    this.attackMarkHighValue(attackData);    break;
            case 'ghostOrderPunish': this.attackGhostOrderPunish(attackData); break;
            case 'masterSummon':     this.attackMasterSummon(attackData);     break;
            case 'focusFire':        this.attackFocusFire(attackData);        break;
            case 'tacticalTrap':     this.attackTacticalTrap(attackData);     break;
            case 'chainRupture':     this.attackChainRupture(attackData);     break;
            // ── Nick Fury ──
            case 'dualPistols':          this.attackDualPistols(attackData);          break;
            case 'quinjetStrike':         this.attackQuinjetStrike(attackData);         break;
            case 'agentSwarm':            this.attackAgentSwarm(attackData);            break;
            case 'orbitalBombardment':    this.attackOrbitalBombardment(attackData);    break;
            case 'commandZoneTrap':       this.attackCommandZoneTrap(attackData);       break;
            // ── Magneto ──
            case 'ironVolley':      this.attackIronVolley(attackData);      break;
            case 'metallicCurtain': this.attackMetallicCurtain(attackData); break;
            case 'ironBulwark':     this.attackIronBulwark(attackData);     break;
            case 'magneticPull':    this.attackMagneticPull(attackData);    break;
            case 'fieldCollapse':   this.attackFieldCollapse(attackData);   break;
        }
    }

    // ════════════════════════════════════════════════════════════
    // ⚔️ ATAQUES — NICK FURY
    // ════════════════════════════════════════════════════════════
    attackDualPistols(attackData) {
        const targets = this.gameManager.champions
            .filter(c => c.hp > 0)
            .sort((a, b) => {
                const dA = Math.hypot(this.getCenterX() - a.getCenterX(), this.getCenterY() - a.getCenterY());
                const dB = Math.hypot(this.getCenterX() - b.getCenterX(), this.getCenterY() - b.getCenterY());
                return dA - dB;
            })
            .slice(0, 2);
        if (targets.length === 0) return;
        targets.forEach(target => {
            this.gameManager.enemyProjectiles.push({
                x: this.getCenterX(), y: this.getCenterY(),
                targetX: target.getCenterX(), targetY: target.getCenterY(),
                speed: 600, damage: attackData.damage,
                owner: this, type: 'bossBullet', radius: 6, color: 'cyan',
                spawnTime: Date.now(), lifespan: 5000,
                targetType: 'champion', target
            });
            this.gameManager.effects.push(new this.gameManager.LaserEffect(
                this.getCenterX(), this.getCenterY(),
                target.getCenterX(), target.getCenterY(), 4, 'cyan', 0.2
            ));
        });
        if (Math.random() < 0.3) this.speak("Acertei em cheio! 🎯");
    }

    attackQuinjetStrike(attackData) {
        const target = this.gameManager.champions.filter(c => c.hp > 0).sort((a, b) => b.hp - a.hp)[0];
        if (!target) return;
        const quinjet = {
            x: this.getCenterX() - 50, y: this.y - 100,
            targetX: target.getCenterX(), targetY: target.getCenterY(),
            speed: 500, damage: attackData.damage, radius: attackData.radius,
            owner: this, spawnTime: Date.now(), lifetime: 3000
        };
        const updateQuinjet = () => {
            if (Date.now() - quinjet.spawnTime > quinjet.lifetime) return false;
            const angle = Math.atan2(quinjet.targetY - quinjet.y, quinjet.targetX - quinjet.x);
            quinjet.x += Math.cos(angle) * quinjet.speed * (1/60);
            quinjet.y += Math.sin(angle) * quinjet.speed * (1/60);
            if (Math.hypot(quinjet.targetX - quinjet.x, quinjet.targetY - quinjet.y) < 30) {
                this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                    quinjet.x, quinjet.y, quinjet.radius, 500, 'orange'
                ));
                this.gameManager.champions.forEach(champion => {
                    if (Math.hypot(quinjet.x - champion.getCenterX(), quinjet.y - champion.getCenterY()) < quinjet.radius && champion.hp > 0) {
                        champion.takeDamage(quinjet.damage, this);
                    }
                });
                return false;
            }
            return true;
        };
        if (!this.gameManager.bossQuinjets) this.gameManager.bossQuinjets = [];
        this.gameManager.bossQuinjets.push({ quinjet, update: updateQuinjet });
        this.speak("Quinjet, neutralize o alvo! ✈️");
    }

    attackAgentSwarm(attackData) {
        for (let i = 0; i < attackData.agentCount; i++) {
            setTimeout(() => { this.gameManager.spawnEnemy(); }, i * 500);
        }
        this.speak("Agentes, ataquem! 💥");
        this.gameManager.showUI('Nick Fury convocou reforços!', 'error');
    }

    attackOrbitalBombardment(attackData) {
        const canvas = this.gameManager.canvas;
        for (let i = 0; i < attackData.missileCount; i++) {
            setTimeout(() => {
                const targetX = 100 + Math.random() * (canvas.width - 200);
                const targetY = 100 + Math.random() * (canvas.height - 200);
                this.gameManager.effects.push(new this.gameManager.TargetLaserEffect(targetX, targetY, 1500, 'red'));
                setTimeout(() => {
                    this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                        targetX, targetY, attackData.missileRadius, 600, 'white'
                    ));
                    this.gameManager.champions.forEach(champion => {
                        if (Math.hypot(targetX - champion.getCenterX(), targetY - champion.getCenterY()) < attackData.missileRadius && champion.hp > 0) {
                            champion.takeDamage(attackData.missileDamage, this);
                        }
                    });
                }, 1500);
            }, i * 800);
        }
        this.speak("Bombardeio orbital autorizado! 🎯");
    }

    attackCommandZoneTrap(attackData) {
        const canvas = this.gameManager.canvas;
        const trapX = 200 + Math.random() * (canvas.width - 400);
        const trapY = 150 + Math.random() * (canvas.height - 300);
        if (!this.gameManager.commandZoneTraps) this.gameManager.commandZoneTraps = [];
        this.gameManager.commandZoneTraps.push({
            x: trapX, y: trapY,
            radius: attackData.radius, duration: attackData.duration,
            damage: attackData.damage, slow: attackData.slow,
            spawnTime: Date.now(), lastDamageTick: Date.now()
        });
        this.speak("Caiam na armadilha! 🕸️");
    }

    // ════════════════════════════════════════════════════════════
    // ⚔️ ATAQUES — MAGNETO
    // ════════════════════════════════════════════════════════════

    // 1. Iron Volley — orbes que crescem com a distância percorrida
    attackIronVolley(attackData) {
        const targets = this.gameManager.champions
            .filter(c => c.hp > 0)
            .slice(0, attackData.count || 2);
        if (targets.length === 0) return;

        targets.forEach((target, i) => {
            setTimeout(() => {
                if (!this.gameManager) return;
                if (!this.gameManager.magnetoOrbs) this.gameManager.magnetoOrbs = [];
                this.gameManager.magnetoOrbs.push({
                    x: this.getCenterX(),
                    y: this.getCenterY(),
                    target,
                    speed: 280,
                    baseDamage: attackData.damage,
                    distTraveled: 0,
                    radius: 10,
                    done: false,
                    trail: [],
                    owner: this
                });
            }, i * 300);
        });

        this.speak("Ferro obedece à minha vontade! ⚙️");
    }

    // 2. Metallic Curtain — bloqueia projéteis por 2s
    attackMetallicCurtain(attackData) {
        this._curtainActive  = true;
        this._curtainEndTime = Date.now() + (attackData.duration || 2000);
        this._curtainRadius  = attackData.radius || 140;

        this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
            this.getCenterX(), this.getCenterY(), this._curtainRadius, 600
        ));
        for (let i = 0; i < 16; i++) {
            const angle = (Math.PI * 2 / 16) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(angle) * this._curtainRadius,
                this.getCenterY() + Math.sin(angle) * this._curtainRadius,
                10, 'silver', 700
            ));
        }
        this.gameManager.showUI('🧲 Cortina Metálica! Projéteis bloqueados por 2s!', 'warning');
        this.speak("Nenhum metal passa por mim!");
    }

    // 3. Iron Bulwark — absorção → anéis de buff (até 3)
    attackIronBulwark(attackData) {
        const rings = Math.min((this._bulwarkRings || 0) + 1, 3);
        this._bulwarkRings    = rings;
        this._bulwarkDmgBonus = rings * 0.12;
        this.isInvulnerable   = true;
        setTimeout(() => { if (this) this.isInvulnerable = false; }, 1200);

        for (let r = 0; r < rings; r++) {
            setTimeout(() => {
                if (!this.gameManager) return;
                this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                    this.getCenterX(), this.getCenterY(), 60 + r * 25, 600
                ));
            }, r * 200);
        }
        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            this.getCenterX(), this.getCenterY() - 50,
            `🔩 ANEL x${rings}`, 'silver', 1200
        ));
        this.speak(`O campo absorveu o impacto. Anel ${rings} formado.`);
    }

    // 4. Magnetic Pull — atrai champions para dentro do escudo (250px)
    attackMagneticPull(attackData) {
        const cx = this.getCenterX();
        const cy = this.getCenterY();

        this.gameManager.champions.forEach(champion => {
            if (champion.hp <= 0) return;
            const dist = Math.hypot(champion.getCenterX() - cx, champion.getCenterY() - cy);
            if (dist > 80) {
                const angle = Math.atan2(cy - champion.getCenterY(), cx - champion.getCenterX());
                const pull  = attackData.pullForce || 90;
                champion.x += Math.cos(angle) * pull;
                champion.y += Math.sin(angle) * pull;
                champion.takeDamage(attackData.damage || 15, this);
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    champion.getCenterX(), champion.getCenterY(), 12, 'silver', 500
                ));
            }
        });

        this.gameManager.champions.filter(c => c.hp > 0).forEach(c => {
            this.gameManager.effects.push(new this.gameManager.LaserEffect(
                cx, cy, c.getCenterX(), c.getCenterY(), 3, 'rgba(180,180,220,0.6)', 0.4
            ));
        });
        this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(cx, cy, 250, 800));
        this.gameManager.showUI('🧲 ATRAÇÃO MAGNÉTICA! Champions puxados!', 'warning');
        this.speak("Venham... para dentro do meu campo!");
    }

    // 5. Field Collapse — AOE pesado + knockback, consome anéis
    attackFieldCollapse(attackData) {
        const cx = this.getCenterX();
        const cy = this.getCenterY();
        const collapseRadius = 250;

        this.gameManager.showUI('⚠️ MAGNETO: Colapso de Campo iminente!', 'error');

        setTimeout(() => {
            if (!this.gameManager) return;
            this.gameManager.champions.forEach(champion => {
                if (champion.hp <= 0) return;
                const dist = Math.hypot(champion.getCenterX() - cx, champion.getCenterY() - cy);
                if (dist < collapseRadius) {
                    const dmgFactor = 1 - (dist / collapseRadius) * 0.5;
                    champion.takeDamage((attackData.damage || 80) * dmgFactor, this);
                    const angle = Math.atan2(champion.getCenterY() - cy, champion.getCenterX() - cx);
                    champion.x += Math.cos(angle) * 70;
                    champion.y += Math.sin(angle) * 70;
                }
            });
            for (let i = 0; i < 4; i++) {
                setTimeout(() => {
                    if (!this.gameManager) return;
                    this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                        cx, cy, collapseRadius * 0.6, 600, 'rgba(140,140,180,0.85)'
                    ));
                    this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                        cx, cy, collapseRadius * (0.4 + i * 0.2), 500
                    ));
                }, i * 120);
            }
            // Consome todos os anéis
            this._bulwarkRings    = 0;
            this._bulwarkDmgBonus = 0;
        }, 1200);

        this.speak("O CAMPO ENTRA EM COLAPSO! 💥");
    }

    // ── Atualização contínua do estado do Magneto ──
    _updateMagnetoState(deltaTime) {
        this._magnetoFieldRot   += deltaTime * 0.0006;
        this._magnetoFieldPulse += deltaTime * 0.004;

        // Cortina expira
        if (this._curtainActive && Date.now() > this._curtainEndTime) {
            this._curtainActive = false;
        }

        // Cortina bloqueia projéteis dos champions
        if (this._curtainActive && this.gameManager.championProjectiles) {
            this.gameManager.championProjectiles = this.gameManager.championProjectiles.filter(p => {
                const dist = Math.hypot(p.x - this.getCenterX(), p.y - this.getCenterY());
                if (dist < (this._curtainRadius || 140)) {
                    this._accumulateBulwarkBoss(p.damage || 20);
                    this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                        p.x, p.y, 10, 'silver', 400
                    ));
                    return false;
                }
                return true;
            });
        }

        // Atualiza orbes em voo
        if (!this.gameManager.magnetoOrbs) return;
        this.gameManager.magnetoOrbs = this.gameManager.magnetoOrbs.filter(orb => {
            if (orb.done || !orb.target || orb.target.hp <= 0) return false;

            const dt     = deltaTime / 1000;
            const dx     = orb.target.getCenterX() - orb.x;
            const dy     = orb.target.getCenterY() - orb.y;
            const dist   = Math.hypot(dx, dy);
            const angle  = Math.atan2(dy, dx);
            const move   = orb.speed * dt;

            orb.distTraveled += move;
            orb.trail.push({ x: orb.x, y: orb.y, life: 1 });
            if (orb.trail.length > 14) orb.trail.shift();
            orb.trail.forEach(p => p.life -= 0.07);

            if (dist < 20) {
                const growFactor  = Math.min(1 + orb.distTraveled / 180, 2.8);
                const blastRadius = 40 * growFactor;
                const bonusDmg    = 1 + (this._bulwarkDmgBonus || 0);
                const totalDmg    = orb.baseDamage * growFactor * bonusDmg;

                orb.target.takeDamage(totalDmg, this);
                this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                    orb.x, orb.y, blastRadius, 500, 'rgba(150,150,180,0.9)'
                ));
                for (let i = 0; i < 10; i++) {
                    const a = (Math.PI * 2 / 10) * i;
                    this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                        orb.x + Math.cos(a) * 20, orb.y + Math.sin(a) * 20, 10, 'silver', 500
                    ));
                }
                orb.done = true;
                return false;
            }

            orb.x += Math.cos(angle) * move;
            orb.y += Math.sin(angle) * move;
            return true;
        });
    }

    // Acumula dano para Iron Bulwark automático
    _accumulateBulwarkBoss(amount) {
        if ((this._bulwarkRings || 0) >= 3) return;
        this._bulwarkDmgAcc = (this._bulwarkDmgAcc || 0) + amount;
        while (this._bulwarkDmgAcc >= 100 && (this._bulwarkRings || 0) < 3) {
            this._bulwarkDmgAcc -= 100;
            this._bulwarkRings   = (this._bulwarkRings || 0) + 1;
            this._bulwarkDmgBonus = this._bulwarkRings * 0.12;
            this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                this.getCenterX(), this.getCenterY() - 55,
                `🔩 ANEL x${this._bulwarkRings}`, 'silver', 1000
            ));
        }
    }

    // ════════════════════════════════════════════════════════════
    // 👾 MINIONS / UTILIDADES
    // ════════════════════════════════════════════════════════════
    spawnMinions(count, type) {
        this.gameManager.showUI(`${this.name} invocou ${count} ${type}s!`, 'error');
        for (let i = 0; i < count; i++) {
            setTimeout(() => { this.gameManager.spawnEnemy(); }, i * 800);
        }
    }

    // ════════════════════════════════════════════════════════════
    // 💥 RECEBER DANO
    // ════════════════════════════════════════════════════════════
    takeDamage(amount, attacker) {
        if (this.isInvulnerable || this.isDead) {
            if (this.isInvulnerable) {
                this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                    this.getCenterX(), this.getCenterY() - 40, 'INVULNERÁVEL!', 'yellow', 800
                ));
            }
            return;
        }

        // ── Escudo de alcance do Magneto ──
        // Ataques vindos de fora de 250px são bloqueados pelo campo magnético
        if (this.type === 'magneto' && attacker && attacker.getCenterX) {
            const dist = Math.hypot(
                attacker.getCenterX() - this.getCenterX(),
                attacker.getCenterY() - this.getCenterY()
            );
            if (dist > 250) {
                // Campo absorve parte do dano e alimenta Bulwark
                this._accumulateBulwarkBoss(amount * 0.5);
                this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                    this.getCenterX(), this.getCenterY() - 35,
                    '🧲 FORA DO ALCANCE', 'silver', 700
                ));
                return; // dano bloqueado
            }
        }

        this.hp -= amount;

        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            this.getCenterX(), this.getCenterY() - 40,
            `-${amount.toFixed(0)}`, 'red', 800
        ));
        for (let i = 0; i < 5; i++) {
            const angle = Math.random() * Math.PI * 2;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(angle) * 20,
                this.getCenterY() + Math.sin(angle) * 20,
                12, 'red', 400
            ));
        }

        // Magneto: dano dentro do escudo alimenta Bulwark
        if (this.type === 'magneto') {
            this._accumulateBulwarkBoss(amount);
        }

        if (this.hp <= 0) this.die();
    }

    // ── Debuffs — Boss imune ──
    applyDisorient(duration)                    { /* imune */ }
    applyStun(duration)                         { /* imune */ }
    applySlow(factor, duration)                 { /* imune */ }
    applyBleed(damagePerTick, duration)         { /* imune */ }
    applyPoison(duration, tickRate, dmgPerTick) { /* imune */ }
    applyInfest(duration, damageReduction)      { /* imune */ }
    applyDisarm(duration)                       { /* imune */ }
    applyConfuse(duration)                      { /* imune */ }

    // ════════════════════════════════════════════════════════════
    // 💀 MORTE
    // ════════════════════════════════════════════════════════════
    die() {
        this.isDead = true;
        this.hp = 0;
        console.log(`💀 Boss ${this.name} derrotado!`);
        this.speak(this.dialogues.defeat);

        // Colapso dos Mestres (Zemo)
        if (this.type === 'baronzemo') {
            const masters = this._bossActiveMasters || [];
            masters.forEach((m, i) => {
                setTimeout(() => {
                    if (!m.isAlive) return;
                    m.isAlive = false;
                    this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                        m.getCenterX(), m.getCenterY(), 50, 500, 'rgba(120,40,255,0.85)'
                    ));
                    this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                        m.getCenterX(), m.getCenterY() - 30, '💀 COLAPSO', '#AA44FF', 1000
                    ));
                }, i * 400);
            });
            if (this.gameManager.troopRegistry) {
                for (const troop of this.gameManager.troopRegistry._troops.values()) {
                    if (troop.troopType === 'sokovian') {
                        setTimeout(() => { troop.isAlive = false; }, Math.random() * 1200);
                    }
                }
            }
            this.gameManager.showUI('🧠 O cérebro morreu... o exército colapsou.', 'success');
        }

        // Explosão massiva
        for (let i = 0; i < 20; i++) {
            setTimeout(() => {
                const angle = Math.random() * Math.PI * 2;
                const dist  = Math.random() * 80;
                this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                    this.getCenterX() + Math.cos(angle) * dist,
                    this.getCenterY() + Math.sin(angle) * dist,
                    60 + Math.random() * 40, 800,
                    ['orange', 'red', 'white', 'cyan'][Math.floor(Math.random() * 4)]
                ));
            }, i * 100);
        }
        setTimeout(() => { this.gameManager.createScreenFlash('white', 0.9, 1000); }, 1500);
        setTimeout(() => { this.unlockBossAsChampion(); }, 3000);
        setTimeout(() => {
            if (this.gameManager && this.gameManager.endBossFight) {
                this.gameManager.endBossFight();
            }
        }, 4000);
    }

    unlockBossAsChampion() {
        const data = BigBad.bossData[this.type];
        const unlockedBosses = JSON.parse(localStorage.getItem('unlockedBosses') || '[]');
        if (!unlockedBosses.includes(this.type)) {
            unlockedBosses.push(this.type);
            localStorage.setItem('unlockedBosses', JSON.stringify(unlockedBosses));
        }
        this.gameManager.showUI(`🎉 ${this.name} DESBLOQUEADO como Champion!`, 'success');
        if (this.gameManager.championLockSystem) {
            this.gameManager.championLockSystem.unlock(this.type);
        }
        this.gameManager.effects.push(new this.gameManager.LevelUpEffect(
            this.gameManager.canvas.width / 2,
            this.gameManager.canvas.height / 2,
            2000
        ));
    }

    // ════════════════════════════════════════════════════════════
    // ⚔️ ATAQUES — BARÃO ZEMO
    // ════════════════════════════════════════════════════════════

    _zemoSelectTarget() {
        const champions = this.gameManager.champions.filter(c => c.hp > 0);
        if (champions.length === 0) return null;
        return champions.reduce((best, c) => {
            const nearEnemies = (this.gameManager.enemies || []).filter(e =>
                e.hp > 0 && Math.hypot(c.getCenterX() - e.getCenterX(), c.getCenterY() - e.getCenterY()) < 150
            ).length;
            const score = (c.dano || 0) + nearEnemies * 10;
            const bestScore = (best.dano || 0) + ((this.gameManager.enemies || []).filter(e =>
                e.hp > 0 && Math.hypot(best.getCenterX() - e.getCenterX(), best.getCenterY() - e.getCenterY()) < 150
            ).length) * 10;
            return score > bestScore ? c : best;
        });
    }

    attackPsyWarScan(attackData) {
        const champions = this.gameManager.champions.filter(c => c.hp > 0);
        if (champions.length === 0) return;
        champions.forEach((c, i) => {
            setTimeout(() => {
                if (!this.gameManager.effects) return;
                this.gameManager.effects.push(new this.gameManager.LaserEffect(
                    this.getCenterX(), this.getCenterY(), c.getCenterX(), c.getCenterY(), 2, '#AA55FF', 0.35
                ));
                this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                    c.getCenterX(), c.getCenterY(), 40, 600
                ));
                if (Math.random() < 0.5) {
                    const saved = c.cooldownBase;
                    c.cooldownBase = Math.floor(saved * 1.2);
                    setTimeout(() => { if (c.hp > 0) c.cooldownBase = saved; }, 2500);
                }
                this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                    c.getCenterX(), c.getCenterY() - 38, '🧠 ANALISADO', '#AA55FF', 1200
                ));
            }, i * 180);
        });
        if (Math.random() < 0.4) this.speak(this.dialogues.combat[Math.floor(Math.random() * 3)]);
    }

    attackTroopWave(attackData) {
        for (let i = 0; i < attackData.count; i++) {
            setTimeout(() => { this.gameManager.spawnEnemy(); }, i * 400);
        }
        this.gameManager.showUI('⚔️ Zemo convoca tropas sokrovianas!', 'warning');
    }

    attackMarkHighValue(attackData) {
        const target = this._zemoSelectTarget();
        if (!target) return;
        this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
            target.getCenterX(), target.getCenterY(), 55, 800
        ));
        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            target.getCenterX(), target.getCenterY() - 44, '🎯 ALVO MARCADO', '#FF4455', 1800
        ));
        this.gameManager.effects.push(new this.gameManager.LaserEffect(
            this.getCenterX(), this.getCenterY(),
            target.getCenterX(), target.getCenterY(), 3, '#FF3344', 0.4
        ));
        target.takeDamage(attackData.damage, this);
        target._zemoMarkBoss    = true;
        target._zemoMarkBossEnd = Date.now() + attackData.duration;
        const RADIUS = 160;
        this.gameManager.enemies.filter(e => e.hp > 0 && !e.reachedEnd).forEach(e => {
            if (Math.hypot(e.getCenterX() - target.getCenterX(), e.getCenterY() - target.getCenterY()) <= RADIUS) {
                e._taunted      = true;
                e._tauntTarget  = target;
                e._tauntEndTime = Date.now() + attackData.duration;
            }
        });
        this.gameManager.showUI(`🎯 Zemo marcou ${target.type} — todos os inimigos focam nele!`, 'error');
        this.speak('Seu Champion mais valioso... agora é meu alvo.');
    }

    attackGhostOrderPunish(attackData) {
        const champions = this.gameManager.champions.filter(c => c.hp > 0);
        if (champions.length < 2) return;
        const tank  = champions.reduce((b, c) => (c.hp / (c.maxHp||1) > b.hp / (b.maxHp||1)) ? c : b);
        const carry = this._zemoSelectTarget();
        if (!carry || carry === tank) return;
        this.gameManager.enemies.filter(e => e.hp > 0 && !e.reachedEnd).forEach(e => {
            if (Math.hypot(e.getCenterX() - tank.getCenterX(), e.getCenterY() - tank.getCenterY()) <= 180) {
                e._ghostForcedTarget = carry;
                e._ghostOrderEndTime = Date.now() + 4000;
            }
        });
        this.gameManager.effects.push(new this.gameManager.LaserEffect(
            tank.getCenterX(), tank.getCenterY(), carry.getCenterX(), carry.getCenterY(), 3, '#AA55FF', 0.5
        ));
        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            tank.getCenterX(), tank.getCenterY() - 40, '👻 IGNORADO', '#AA55FF', 1400
        ));
        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            carry.getCenterX(), carry.getCenterY() - 44, '👻 EXPOSTO', '#FF3355', 1400
        ));
        carry.takeDamage(attackData.damage, this);
        this.gameManager.showUI('👻 Ordem Fantasma de Zemo: formação quebrada!', 'error');
        this.speak('Sem o tank, você está nu.');
    }

    attackMasterSummon(attackData) {
        const types  = ['enchantress', 'scarlettdynamo', 'strucker', 'radioactiveman'];
        const chosen = types[Math.floor(Math.random() * types.length)];
        const labels = {
            enchantress: 'Encantatriz', scarlettdynamo: 'Dínamo Escarlate',
            strucker: 'Barão Strucker', radioactiveman: 'Homem Radioativo',
        };
        const angle = Math.random() * Math.PI * 2;
        const sx = this.getCenterX() + Math.cos(angle) * 70;
        const sy = this.getCenterY() + Math.sin(angle) * 70;
        if (!this._bossActiveMasters) this._bossActiveMasters = [];
        if (typeof MasterOfEvil !== 'undefined') {
            const master = new MasterOfEvil(sx - 24, sy - 24, chosen, this, this.gameManager);
            this._bossActiveMasters.push(master);
            this.gameManager.troopRegistry?.register(master);
            if (!this.gameManager._bossMasters) this.gameManager._bossMasters = [];
            this.gameManager._bossMasters.push(master);
        }
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                if (!this.gameManager.effects) return;
                this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                    sx, sy, 28 + i * 14, 420, 'rgba(140,50,255,0.85)'
                ));
            }, i * 65);
        }
        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            sx, sy - 44, `⭐ ${labels[chosen].toUpperCase()}!`, '#AA44FF', 2000
        ));
        this.gameManager.showUI(`⭐ Zemo invocou ${labels[chosen]}!`, 'ultimate');
        this.speak(`${labels[chosen]}... é hora de trabalhar.`);
    }

    attackFocusFire(attackData) {
        const targets = this.gameManager.champions
            .filter(c => c.hp > 0)
            .sort((a, b) => (b.dano || 0) - (a.dano || 0))
            .slice(0, attackData.count);
        if (targets.length === 0) return;
        targets.forEach((t, i) => {
            setTimeout(() => {
                if (t.hp <= 0) return;
                t.takeDamage(attackData.damage, this);
                this.gameManager.effects.push(new this.gameManager.LaserEffect(
                    this.getCenterX(), this.getCenterY(), t.getCenterX(), t.getCenterY(), 5, '#FF2244', 0.5
                ));
                this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                    t.getCenterX(), t.getCenterY(), 40, 350, 'rgba(200,30,60,0.85)'
                ));
                this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                    t.getCenterX(), t.getCenterY() - 36, `⚔️ ${attackData.damage}`, '#FF2244', 700
                ));
            }, i * 250);
        });
        this.speak('Elimine os mais fortes primeiro.');
    }

    attackTacticalTrap(attackData) {
        const target = this._zemoSelectTarget();
        const canvas = this.gameManager.canvas;
        const tx = target
            ? target.getCenterX() + (Math.random() - 0.5) * 60
            : 200 + Math.random() * (canvas.width - 400);
        const ty = target
            ? target.getCenterY() + (Math.random() - 0.5) * 60
            : 150 + Math.random() * (canvas.height - 300);
        this.gameManager.effects.push(new this.gameManager.TargetLaserEffect(tx, ty, 1200, '#AA33FF'));
        setTimeout(() => {
            if (!this.gameManager.commandZoneTraps) this.gameManager.commandZoneTraps = [];
            this.gameManager.commandZoneTraps.push({
                x: tx, y: ty,
                radius: attackData.radius, duration: attackData.duration,
                damage: attackData.damage, slow: 0.45,
                spawnTime: Date.now(), lastDamageTick: Date.now(),
                color: '#8822FF',
            });
            this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(tx, ty, 60, 500));
            this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                tx, ty - 30, '⚠️ ZONA TÁTICA', '#AA33FF', 1500
            ));
        }, 1200);
        this.speak('O campo de batalha é meu tabuleiro.');
    }

    attackChainRupture(attackData) {
        const champions = this.gameManager.champions.filter(c => c.hp > 0);
        if (champions.length === 0) return;
        champions.forEach((c, i) => {
            this.gameManager.effects.push(new this.gameManager.LaserEffect(
                this.getCenterX(), this.getCenterY(), c.getCenterX(), c.getCenterY(), 3, '#CC2244', 0.4
            ));
            setTimeout(() => {
                if (c.hp <= 0) return;
                c.takeDamage(attackData.damage, this);
                this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                    c.getCenterX(), c.getCenterY(), attackData.radius, 600, 'rgba(180,30,60,0.9)'
                ));
                champions.forEach(other => {
                    if (other === c || other.hp <= 0) return;
                    if (Math.hypot(c.getCenterX() - other.getCenterX(), c.getCenterY() - other.getCenterY()) <= attackData.radius) {
                        other.takeDamage(attackData.damage * 0.5, this);
                    }
                });
                this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                    c.getCenterX(), c.getCenterY() - 40, `💀 RUPTURA ${attackData.damage}`, '#FF2233', 900
                ));
            }, 400 + i * 350);
        });
        this.gameManager.showUI('💀 EXPLOSÃO EM CADEIA — Doutrina Zemo!', 'error');
        this.speak('A Doutrina é perfeita. Cada peça no lugar certo.');
    }

    // ════════════════════════════════════════════════════════════
    // ZEMO BOSS — MOVIMENTO INTELIGENTE
    // ════════════════════════════════════════════════════════════
    _updateZemoMovement(deltaTime) {
        const canvas   = this.gameManager.canvas;
        const champions = this.gameManager.champions.filter(c => c.hp > 0);
        this.moveCooldown -= deltaTime;
        if (this.moveCooldown <= 0) {
            if (this.currentPhase === 1) {
                this._zemoMoveMode = 'patrol';
                this.targetY = 80 + Math.random() * (canvas.height - 160);
                this.moveCooldown = 2800;
            } else if (this.currentPhase === 2) {
                const target = this._zemoSelectTarget();
                if (target) {
                    this._zemoMoveMode = 'flank';
                    this.targetY = Math.max(60, Math.min(canvas.height - 60,
                        target.getCenterY() + (Math.random() - 0.5) * 80));
                    this.moveCooldown = 2000;
                } else {
                    this.targetY = 80 + Math.random() * (canvas.height - 160);
                    this.moveCooldown = 2500;
                }
            } else {
                const priority = this._zemoPriorityTarget;
                if (priority && priority.hp > 0) {
                    this._zemoMoveMode = 'chase';
                    this.targetY = Math.max(60, Math.min(canvas.height - 60, priority.getCenterY()));
                    const targetX = Math.min(this.x + 30, canvas.width * 0.35);
                    this.x += (targetX - this.x) * 0.015;
                    this.moveCooldown = 1400;
                } else {
                    this.targetY = 80 + Math.random() * (canvas.height - 160);
                    this.moveCooldown = 1800;
                }
            }
        }
        const dy = this.targetY - this.y;
        if (Math.abs(dy) > 4) {
            this.y += Math.sign(dy) * this.moveSpeed * (deltaTime / 1000);
        }
    }

    // ════════════════════════════════════════════════════════════
    // ZEMO BOSS — INTELIGÊNCIA REATIVA
    // ════════════════════════════════════════════════════════════
    _updateZemoIntelligence(deltaTime) {
        const now = Date.now();
        if (this._zemoReactCooldown > 0) this._zemoReactCooldown -= deltaTime;
        if (this._zemoPriorityTimer  > 0) this._zemoPriorityTimer  -= deltaTime;
        this._zemoScanTimer -= deltaTime;

        const scanInterval = this.currentPhase >= 3 ? 800 : 1500;
        if (this._zemoScanTimer <= 0) {
            this._zemoScanTimer = scanInterval;
            this._zemoPriorityTarget = this._zemoSelectTarget();
            if (this._zemoPriorityTarget) {
                this._zemoAddTacticalLine(this._zemoPriorityTarget, 'priority');
            }
        }
        if (this._zemoReactCooldown <= 0 && this.currentPhase >= 2) {
            const activeCmd = this.gameManager.activeCommander;
            if (activeCmd && activeCmd.hp > 0) {
                this._zemoReactToCommander(activeCmd);
                this._zemoReactCooldown = 5000;
            }
        }
        if (this.currentPhase >= 2) {
            this.gameManager.champions.forEach(c => {
                if (c.hp <= 0) return;
                const lastReact = this._zemoAntiMeta[c.type] || 0;
                if (now - lastReact < 12000) return;
                const reacted = this._zemoAntiMetaReact(c);
                if (reacted) this._zemoAntiMeta[c.type] = now;
            });
        }
        if (this.currentPhase >= 3 && this._zemoReactCooldown <= 0) {
            this._zemoExecutePerfectPlan();
            this._zemoReactCooldown = 7000;
        }
    }

    _zemoReactToCommander(commander) {
        const order = commander.commanderOrder;
        if (!order) return;
        if (order.type === 'barrier') {
            this.speak('Proteção? Vou contornar isso.');
            const protected_ = order.target;
            if (protected_ && protected_.hp > 0) {
                this.gameManager.enemies.filter(e => e.hp > 0).forEach(e => {
                    if (Math.hypot(e.getCenterX() - protected_.getCenterX(), e.getCenterY() - protected_.getCenterY()) < 140) {
                        e._ghostForcedTarget = this._zemoSelectTarget();
                        e._ghostOrderEndTime = Date.now() + 4000;
                    }
                });
                this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                    protected_.getCenterX(), protected_.getCenterY() - 46, '👻 BARREIRA IGNORADA', '#AA33FF', 1600
                ));
            }
        } else if (order.type === 'focus') {
            this.speak('Foco concentrado? Vou dividir sua atenção.');
            this.gameManager.enemies.filter(e => e.hp > 0 && !e.reachedEnd).slice(0, 4).forEach(e => {
                e._focusTarget        = null;
                e._ghostForcedTarget  = null;
            });
            for (let i = 0; i < 2; i++) {
                setTimeout(() => this.gameManager.spawnEnemy(), i * 600);
            }
            this.gameManager.showUI('⚔️ Zemo responde: tropas se dispersam!', 'warning');
        }
    }

    _zemoAntiMetaReact(champion) {
        const type = champion.type;
        if (type === 'ironman') {
            if (champion.isFlying || champion.isPatrolMode) {
                this.speak('Tecnologia não vai te salvar.');
                this._zemoBossActiveMasters.forEach(m => {
                    if (m.isAlive) { m._focusTarget = champion; m._orderEndTime = Date.now() + 8000; }
                });
                this._zemoAddTacticalLine(champion, 'chase');
                return true;
            }
        } else if (type === 'captainamerica') {
            this.speak('O escudo não funciona se você não puder usá-lo.');
            this.gameManager.enemies.filter(e => e.hp > 0).forEach(e => {
                if (Math.hypot(e.getCenterX() - champion.getCenterX(), e.getCenterY() - champion.getCenterY()) < 120) {
                    const alt = this.gameManager.champions.filter(c => c !== champion && c.hp > 0).sort((a, b) => a.hp - b.hp)[0];
                    if (alt) { e._ghostForcedTarget = alt; e._ghostOrderEndTime = Date.now() + 5000; }
                }
            });
            this._zemoAddTacticalLine(champion, 'ignore');
            return true;
        } else if (type === 'ultron' || type === 'infinityultron') {
            this.speak('Cada drone seu é uma explosão minha.');
            if (this.gameManager.troopRegistry) {
                for (const t of this.gameManager.troopRegistry._troops.values()) {
                    if (!t.isAlive) continue;
                    if (Math.hypot(t.getCenterX() - champion.getCenterX(), t.getCenterY() - champion.getCenterY()) < 130) {
                        t.takeDamage(45, this);
                        this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                            t.getCenterX(), t.getCenterY(), 14, '#AA33FF', 400
                        ));
                    }
                }
            }
            this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                champion.getCenterX(), champion.getCenterY(), 110, 600, 'rgba(150,40,255,0.7)'
            ));
            this.gameManager.showUI('💀 Zemo usa os drones do Ultron CONTRA você!', 'error');
            return true;
        }
        return false;
    }

    _zemoExecutePerfectPlan() {
        const champions = this.gameManager.champions.filter(c => c.hp > 0);
        if (champions.length === 0) return;
        this.speak('O Plano Perfeito está em execução.');
        this.gameManager.showUI('🧠 PLANO PERFEITO — Zemo está fechando a armadilha!', 'error');
        champions.forEach((c, i) => {
            setTimeout(() => {
                if (c.hp <= 0) return;
                this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(c.getCenterX(), c.getCenterY(), 70, 800));
                this.gameManager.effects.push(new this.gameManager.TextPopEffect(c.getCenterX(), c.getCenterY() - 50, '⚠️ CERCADO', '#FF3344', 1500));
                const nearEnemies = this.gameManager.enemies.filter(e => e.hp > 0 && !e.reachedEnd).sort(() => Math.random() - 0.5).slice(0, 3);
                nearEnemies.forEach(e => { e._ghostForcedTarget = c; e._ghostOrderEndTime = Date.now() + 5000; });
                c.takeDamage(30, this);
                this._zemoAddTacticalLine(c, 'surround');
            }, i * 300);
        });
        if (this.gameManager.createScreenFlash) {
            setTimeout(() => this.gameManager.createScreenFlash('rgba(100,20,180,0.25)', 0.3, 600), 400);
        }
    }

    // ════════════════════════════════════════════════════════════
    // ZEMO BOSS — LINHAS TÁTICAS VISUAIS
    // ════════════════════════════════════════════════════════════
    _zemoAddTacticalLine(champion, mode) {
        this._zemoTacticalLines = this._zemoTacticalLines.filter(l => l.target !== champion);
        const colors = { priority: '#FF3344', chase: '#FF8800', ignore: '#5533AA', surround: '#AA00FF' };
        this._zemoTacticalLines.push({
            target: champion, mode, color: colors[mode] || '#AA33FF', born: Date.now(), life: 3500,
        });
    }

    _updateZemoTacticalLines(deltaTime) {
        const now = Date.now();
        this._zemoTacticalLines = this._zemoTacticalLines.filter(l => {
            if (l.target.hp <= 0) return false;
            return now - l.born < l.life;
        });
    }

    _drawZemoTacticalUI(ctx) {
        const now  = Date.now();
        const time = now / 1000;
        const cx   = this.getCenterX();
        const cy   = this.getCenterY();
        ctx.save();
        this._zemoTacticalLines.forEach(line => {
            if (!line.target || line.target.hp <= 0) return;
            const tx  = line.target.getCenterX();
            const ty  = line.target.getCenterY();
            const age = (now - line.born) / line.life;
            const alpha = (1 - age) * 0.55;
            ctx.strokeStyle    = `rgba(${this._hexToRgbStr(line.color)},${alpha})`;
            ctx.lineWidth      = line.mode === 'priority' ? 2.5 : 1.5;
            ctx.setLineDash([6, 6]);
            ctx.lineDashOffset = -time * 28;
            ctx.shadowColor    = line.color;
            ctx.shadowBlur     = 8;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(tx, ty);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.shadowBlur     = 0;
            ctx.lineDashOffset = 0;
            const icons = { priority: '🎯', chase: '🏃', ignore: '👁️', surround: '⚠️' };
            const pulse = 0.7 + Math.sin(time * 7) * 0.3;
            ctx.globalAlpha = pulse * (1 - age);
            ctx.font = '14px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'alphabetic';
            ctx.fillText(icons[line.mode] || '🎯', tx, ty - (line.target.height || 50) - 10);
            const rPulse = 28 + Math.sin(time * 5) * 6;
            ctx.globalAlpha = alpha * 0.7;
            ctx.strokeStyle = line.color;
            ctx.lineWidth   = 1.5;
            ctx.setLineDash([3, 4]);
            ctx.beginPath();
            ctx.arc(tx, ty, rPulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        });
        ctx.globalAlpha = 1;
        ctx.restore();
    }

    _hexToRgbStr(hex) {
        const h = hex.replace('#', '');
        const r = parseInt(h.substring(0,2), 16);
        const g = parseInt(h.substring(2,4), 16);
        const b = parseInt(h.substring(4,6), 16);
        return `${r},${g},${b}`;
    }

    // ════════════════════════════════════════════════════════════
    // 📦 AUXILIARES
    // ════════════════════════════════════════════════════════════
    getCenterX() { return this.x + this.width  / 2; }
    getCenterY() { return this.y + this.height / 2; }

    // ════════════════════════════════════════════════════════════
    // 🎨 DRAW PRINCIPAL
    // ════════════════════════════════════════════════════════════
    draw(ctx) {
        if (this.isDead) return;

        const data    = BigBad.bossData[this.type];
        const centerX = this.getCenterX() + this.shakeOffset.x;
        const centerY = this.getCenterY() + this.shakeOffset.y;

        ctx.save();
        ctx.globalAlpha = this.camoAlpha;

        // ── Glitch camuflagem (Nick Fury) ──
        if (this.isCamoActive) {
            ctx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
            for (let i = 0; i < 8; i++) {
                const lineY = this.y + Math.random() * this.height;
                ctx.strokeStyle = `rgba(100,200,255,${Math.random() * 0.5})`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(this.x - 30, lineY);
                ctx.lineTo(this.x + this.width + 30, lineY);
                ctx.stroke();
            }
        }

        const time = Date.now() / 1000;

        // ── Linhas táticas Zemo ──
        if (this.type === 'baronzemo' && this._zemoTacticalLines) {
            this._drawZemoTacticalUI(ctx);
        }

        // ── Aura externa pulsante ──
        for (let layer = 3; layer >= 1; layer--) {
            const layerSize  = 120 + layer * 30 + Math.sin(time * 2 + layer) * 20;
            const layerAlpha = (this.glowIntensity * 0.15) / layer;
            const isZemo     = this.type === 'baronzemo';
            const isMagneto  = this.type === 'magneto';

            const auraGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, layerSize);
            if (isMagneto) {
                auraGradient.addColorStop(0,   `rgba(140,140,180,${layerAlpha})`);
                auraGradient.addColorStop(0.5, `rgba(90,90,130,${layerAlpha * 0.7})`);
            } else if (isZemo) {
                auraGradient.addColorStop(0,   `rgba(130,40,255,${layerAlpha})`);
                auraGradient.addColorStop(0.5, `rgba(80,20,180,${layerAlpha * 0.7})`);
            } else {
                auraGradient.addColorStop(0,   `rgba(255,50,0,${layerAlpha})`);
                auraGradient.addColorStop(0.5, `rgba(255,100,0,${layerAlpha * 0.7})`);
            }
            auraGradient.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = auraGradient;
            ctx.beginPath();
            ctx.arc(centerX, centerY, layerSize, 0, Math.PI * 2);
            ctx.fill();
        }

        // ── Raios de energia orbital ──
        const numRays = 12;
        for (let i = 0; i < numRays; i++) {
            const rayAngle  = (Math.PI * 2 / numRays) * i + time * 0.5;
            const rayLength = 80 + Math.sin(time * 3 + i) * 20;
            const rayAlpha  = 0.4 + Math.sin(time * 4 + i) * 0.3;

            const rayGradient = ctx.createLinearGradient(
                centerX, centerY,
                centerX + Math.cos(rayAngle) * rayLength,
                centerY + Math.sin(rayAngle) * rayLength
            );
            const rayColor = this.type === 'magneto' ? '160,160,200' :
                             this.type === 'baronzemo' ? '150,50,255' : '255,100,0';
            rayGradient.addColorStop(0,   `rgba(${rayColor},${rayAlpha})`);
            rayGradient.addColorStop(0.6, `rgba(${rayColor},${rayAlpha * 0.5})`);
            rayGradient.addColorStop(1,   `rgba(${rayColor},0)`);

            ctx.strokeStyle = rayGradient;
            ctx.lineWidth   = 2;
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.lineTo(
                centerX + Math.cos(rayAngle) * rayLength,
                centerY + Math.sin(rayAngle) * rayLength
            );
            ctx.stroke();
        }

        // ── Anel rotacionando ──
        if (!this.isInvulnerable || Math.floor(time * 4) % 2 === 0) {
            const ringRadius   = this.width * 0.75;
            const ringRotation = time * 1.5;
            const ringAlpha    = this.glowIntensity * 0.7;

            ctx.save();
            ctx.strokeStyle = this.type === 'magneto'
                ? `rgba(160,160,200,${ringAlpha})`
                : this.isInvulnerable
                    ? `rgba(255,255,100,${ringAlpha})`
                    : `rgba(255,100,50,${ringAlpha})`;
            ctx.lineWidth   = 3;
            ctx.shadowColor = this.type === 'magneto' ? 'silver' :
                              this.isInvulnerable ? 'yellow' : 'red';
            ctx.shadowBlur  = 20;
            ctx.setLineDash([15, 8]);
            ctx.lineDashOffset = -ringRotation * 30;
            ctx.beginPath();
            ctx.arc(centerX, centerY, ringRadius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.shadowBlur = 0;
            ctx.restore();

            // Marcadores no anel
            for (let m = 0; m < 8; m++) {
                const markerAngle = (Math.PI * 2 / 8) * m + ringRotation;
                const mx = centerX + Math.cos(markerAngle) * ringRadius;
                const my = centerY + Math.sin(markerAngle) * ringRadius;
                ctx.fillStyle = this.type === 'magneto'
                    ? `rgba(180,180,210,${ringAlpha})`
                    : this.isInvulnerable
                        ? `rgba(255,255,100,${ringAlpha})`
                        : `rgba(255,100,50,${ringAlpha})`;
                ctx.shadowColor = this.type === 'magneto' ? 'silver' :
                                  this.isInvulnerable ? 'yellow' : 'red';
                ctx.shadowBlur  = 10;
                ctx.beginPath();
                ctx.arc(mx, my, 4, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.shadowBlur = 0;

        // ── Imagem do boss ──
        ctx.shadowColor   = 'rgba(0,0,0,0.7)';
        ctx.shadowBlur    = 30;
        ctx.shadowOffsetX = 10;
        ctx.shadowOffsetY = 10;
        if (this.image.complete && !this.image.isFallback) {
            ctx.drawImage(this.image, this.x + this.shakeOffset.x, this.y + this.shakeOffset.y, this.width, this.height);
        } else {
            const fb = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, this.width / 2);
            fb.addColorStop(0, this.type === 'magneto' ? 'rgba(120,120,180,1)' : 'rgba(200,0,0,1)');
            fb.addColorStop(1, this.type === 'magneto' ? 'rgba(60,60,100,1)'   : 'rgba(100,0,0,1)');
            ctx.fillStyle = fb;
            ctx.fillRect(this.x + this.shakeOffset.x, this.y + this.shakeOffset.y, this.width, this.height);
            ctx.fillStyle = 'white';
            ctx.font = 'bold 20px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(this.type === 'magneto' ? '🧲' : 'BOSS', centerX, centerY + 8);
        }
        ctx.shadowBlur    = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        // ── Contorno hexagonal ──
        const hexRadius = this.width / 2 + 15;
        ctx.save();
        ctx.translate(centerX, centerY);
        for (let layer = 0; layer < 2; layer++) {
            const layerRadius = hexRadius + layer * 8;
            const layerAlpha  = this.glowIntensity * (1 - layer * 0.3);
            ctx.strokeStyle = this.type === 'magneto'
                ? `rgba(160,160,200,${layerAlpha})`
                : this.isInvulnerable
                    ? `rgba(255,255,0,${layerAlpha})`
                    : `rgba(255,0,0,${layerAlpha})`;
            ctx.lineWidth   = 5 - layer * 2;
            ctx.shadowColor = this.type === 'magneto' ? 'silver' :
                              this.isInvulnerable ? 'yellow' : 'red';
            ctx.shadowBlur  = 25;
            ctx.beginPath();
            for (let i = 0; i <= 6; i++) {
                const angle = (Math.PI * 2 / 6) * i - Math.PI / 2;
                const hx = Math.cos(angle) * layerRadius;
                const hy = Math.sin(angle) * layerRadius;
                if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
            }
            ctx.closePath();
            ctx.stroke();
        }
        ctx.shadowBlur = 0;
        ctx.restore();

        // ── Campo magnético Magneto ──
        if (this.type === 'magneto') {
            this._drawMagnetoField(ctx);
        }

        // ── Nome do Boss ──
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillRect(centerX - 80, this.y - 35, 160, 25);
        ctx.strokeStyle = this.type === 'magneto'
            ? 'rgba(160,160,210,0.9)'
            : 'rgba(255,0,0,0.9)';
        ctx.lineWidth   = 2;
        ctx.strokeRect(centerX - 80, this.y - 35, 160, 25);
        ctx.fillStyle   = 'rgba(255,255,255,0.95)';
        ctx.font        = 'bold 16px Arial';
        ctx.textAlign   = 'center';
        ctx.shadowColor = this.type === 'magneto' ? 'rgba(180,180,220,1)' : 'rgba(255,0,0,1)';
        ctx.shadowBlur  = 10;
        ctx.fillText(this.name.toUpperCase(), centerX, this.y - 17);
        ctx.shadowBlur  = 0;

        // ── Indicador de fase ──
        const phaseBoxY = this.y - 55;
        ctx.fillStyle = 'rgba(0,0,0,0.9)';
        ctx.fillRect(centerX - 60, phaseBoxY, 120, 18);
        ctx.strokeStyle = this.isInvulnerable ? 'rgba(255,255,0,1)' : 'rgba(255,100,0,1)';
        ctx.lineWidth   = 2;
        ctx.strokeRect(centerX - 60, phaseBoxY, 120, 18);
        const segmentWidth = 120 / this.maxPhases;
        for (let p = 0; p < this.maxPhases; p++) {
            if (p < this.currentPhase) {
                ctx.fillStyle = p === this.currentPhase - 1 ? 'rgba(255,100,0,0.9)' : 'rgba(100,100,100,0.5)';
                ctx.fillRect(centerX - 60 + p * segmentWidth + 2, phaseBoxY + 2, segmentWidth - 4, 14);
            }
        }
        ctx.fillStyle = 'white';
        ctx.font      = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`FASE ${this.currentPhase}/${this.maxPhases}`, centerX, phaseBoxY + 13);

        // ── Barra de HP ──
        const barWidth  = 200;
        const barHeight = 25;
        const barX      = centerX - barWidth / 2;
        const barY      = this.y + this.height + 20;
        const bgGrad    = ctx.createLinearGradient(barX, barY, barX, barY + barHeight);
        bgGrad.addColorStop(0, 'rgba(20,20,20,0.95)');
        bgGrad.addColorStop(1, 'rgba(10,10,10,0.95)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(barX, barY, barWidth, barHeight);

        const segW2     = barWidth / this.maxPhases;
        const hpPercent = this.hp / this.maxHp;
        for (let i = 0; i < this.maxPhases; i++) {
            const segStart = i / this.maxPhases;
            const segEnd   = (i + 1) / this.maxPhases;
            if (hpPercent > segStart) {
                const fillPct = Math.min((hpPercent - segStart) / (segEnd - segStart), 1);
                const hpGrad  = ctx.createLinearGradient(barX + i * segW2, barY, barX + i * segW2, barY + barHeight);
                if (this.type === 'magneto') {
                    const colors = [['160,160,200','100,100,150'],['140,140,180','80,80,130'],['120,120,160','60,60,110']];
                    hpGrad.addColorStop(0, `rgba(${colors[i][0]},1)`);
                    hpGrad.addColorStop(1, `rgba(${colors[i][1]},1)`);
                } else if (i === 0) {
                    hpGrad.addColorStop(0, 'rgba(255,50,50,1)');
                    hpGrad.addColorStop(1, 'rgba(200,0,0,1)');
                } else if (i === 1) {
                    hpGrad.addColorStop(0, 'rgba(255,150,0,1)');
                    hpGrad.addColorStop(1, 'rgba(200,100,0,1)');
                } else {
                    hpGrad.addColorStop(0, 'rgba(255,255,0,1)');
                    hpGrad.addColorStop(1, 'rgba(200,150,0,1)');
                }
                ctx.fillStyle = hpGrad;
                ctx.fillRect(barX + i * segW2 + 2, barY + 2, (segW2 - 4) * fillPct, barHeight - 4);
                ctx.fillStyle = `rgba(255,255,255,${0.3 * this.glowIntensity})`;
                ctx.fillRect(barX + i * segW2 + 2, barY + 2, (segW2 - 4) * fillPct, (barHeight - 4) / 3);
            }
            if (i < this.maxPhases - 1) {
                ctx.strokeStyle = 'rgba(255,255,255,0.7)';
                ctx.lineWidth   = 3;
                ctx.beginPath();
                ctx.moveTo(barX + (i + 1) * segW2, barY);
                ctx.lineTo(barX + (i + 1) * segW2, barY + barHeight);
                ctx.stroke();
            }
        }
        ctx.strokeStyle = this.isInvulnerable ? 'rgba(255,255,0,1)' : 'rgba(255,0,0,0.9)';
        ctx.lineWidth   = 2;
        ctx.strokeRect(barX, barY, barWidth, barHeight);
        ctx.fillStyle   = 'white';
        ctx.font        = 'bold 13px Arial';
        ctx.textAlign   = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur  = 4;
        ctx.fillText(`${Math.max(0, Math.floor(this.hp))} / ${this.maxHp}`, centerX, barY + 17);
        ctx.shadowBlur  = 0;

        // ── Indicador camuflagem ──
        if (this.isCamoActive) {
            ctx.globalAlpha = 1;
            ctx.fillStyle   = 'rgba(100,200,255,0.9)';
            ctx.font        = 'bold 16px Arial';
            ctx.textAlign   = 'center';
            ctx.shadowColor = 'rgba(100,200,255,1)';
            ctx.shadowBlur  = 15;
            ctx.fillText('CAMUFLADO', centerX, this.y + this.height + 75);
            ctx.shadowBlur  = 0;
        }

        // ── Indicadores Zemo ──
        if (this.type === 'baronzemo') {
            const modeLabels = ['', '🧠 LEITURA', '⚔️ CONTRA-ATAQUE', '💀 DOMÍNIO'];
            const modeColors = ['', '#AA88FF',    '#FF8844',           '#FF2244'];
            const modeLabel  = modeLabels[this.currentPhase] || '';
            const modeColor  = modeColors[this.currentPhase] || '#FFFFFF';
            const modeAlpha  = 0.75 + Math.sin(time * 3) * 0.2;
            const bx = centerX - 55, by = this.y - 72;
            ctx.fillStyle = 'rgba(8,2,18,0.82)';
            ctx.beginPath(); ctx.roundRect(bx, by, 110, 15, 4); ctx.fill();
            ctx.fillStyle = modeColor;
            ctx.globalAlpha = modeAlpha;
            ctx.font = 'bold 9px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.shadowColor = modeColor;
            ctx.shadowBlur  = 8;
            ctx.fillText(modeLabel, centerX, by + 7);
            ctx.shadowBlur  = 0;
            ctx.globalAlpha = 1;
            const moveModeLabels = { patrol: '👁️ PATRULHA', flank: '↗️ FLANQUEANDO', chase: '🏃 PERSEGUINDO' };
            const mml = moveModeLabels[this._zemoMoveMode] || '';
            if (mml) {
                ctx.globalAlpha = 0.55;
                ctx.font = '7px Arial';
                ctx.fillStyle = '#CCAAFF';
                ctx.fillText(mml, centerX, by + 22);
                ctx.globalAlpha = 1;
            }
            ctx.textBaseline = 'alphabetic';
        }

        ctx.restore();
    }

    // ════════════════════════════════════════════════════════════
    // 🧲 DRAW DO CAMPO MAGNÉTICO (Magneto)
    // ════════════════════════════════════════════════════════════
    _drawMagnetoField(ctx) {
        const cx  = this.getCenterX();
        const cy  = this.getCenterY();
        const t   = Date.now() / 1000;
        const rot = this._magnetoFieldRot || t * 0.6;

        ctx.save();

        // ── Anel tracejado do escudo de 250px ──
        ctx.strokeStyle    = `rgba(180,180,220,${0.16 + Math.sin(t * 2) * 0.07})`;
        ctx.lineWidth      = 1.5;
        ctx.setLineDash([8, 10]);
        ctx.lineDashOffset = -t * 18;
        ctx.beginPath();
        ctx.arc(cx, cy, 250, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;

        // Label
        ctx.fillStyle   = 'rgba(200,200,230,0.6)';
        ctx.font        = '8px Arial';
        ctx.textAlign   = 'center';
        ctx.fillText('— CAMPO MAGNÉTICO —', cx, cy - 258);

        // ── Linhas de força (4 arcos orbitando) ──
        for (let i = 0; i < 4; i++) {
            const angle = rot + (Math.PI / 2) * i;
            const lx1   = cx + Math.cos(angle) * 65;
            const ly1   = cy + Math.sin(angle) * 65;
            const lx2   = cx + Math.cos(angle + Math.PI) * 65;
            const ly2   = cy + Math.sin(angle + Math.PI) * 65;

            ctx.save();
            ctx.strokeStyle = `rgba(160,160,200,${0.5 + Math.sin(t * 4 + i) * 0.25})`;
            ctx.lineWidth   = 2;
            ctx.shadowColor = 'rgba(140,140,200,0.7)';
            ctx.shadowBlur  = 8;
            ctx.beginPath();
            ctx.moveTo(lx1, ly1);
            ctx.bezierCurveTo(
                cx + Math.cos(angle + 0.9) * 90,
                cy + Math.sin(angle + 0.9) * 90,
                cx + Math.cos(angle + Math.PI - 0.9) * 90,
                cy + Math.sin(angle + Math.PI - 0.9) * 90,
                lx2, ly2
            );
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.restore();
        }

        // ── Cortina Metálica ativa ──
        if (this._curtainActive) {
            const curtAlpha = 0.4 + Math.sin(t * 10) * 0.2;
            ctx.save();
            ctx.shadowColor = 'rgba(210,210,240,0.9)';
            ctx.shadowBlur  = 20;
            ctx.strokeStyle = `rgba(210,210,240,${curtAlpha})`;
            ctx.lineWidth   = 5;
            ctx.beginPath();
            ctx.arc(cx, cy, this._curtainRadius || 140, 0, Math.PI * 2);
            ctx.stroke();
            const cg = ctx.createRadialGradient(cx, cy, 100, cx, cy, 145);
            cg.addColorStop(0,   'rgba(200,200,230,0)');
            cg.addColorStop(0.7, `rgba(200,200,230,${curtAlpha * 0.25})`);
            cg.addColorStop(1,   `rgba(220,220,255,${curtAlpha * 0.5})`);
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.arc(cx, cy, 145, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;

            // Label cortina
            ctx.fillStyle   = `rgba(220,220,255,${curtAlpha})`;
            ctx.font        = 'bold 10px Arial';
            ctx.textAlign   = 'center';
            ctx.fillText('⚙️ CORTINA METÁLICA', cx, cy - 148);
            ctx.restore();
        }

        // ── Anéis de Bulwark ──
        const rings = this._bulwarkRings || 0;
        for (let r = 0; r < rings; r++) {
            const ringR = 70 + r * 14;
            const rRot  = (rot * (r % 2 === 0 ? 1 : -1.4)) + r * 1.2;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(rRot);
            ctx.strokeStyle = `rgba(170,170,195,${0.8 - r * 0.15})`;
            ctx.lineWidth   = 3;
            ctx.shadowColor = 'silver';
            ctx.shadowBlur  = 10;
            for (let seg = 0; seg < 3; seg++) {
                const start = (Math.PI * 2 / 3) * seg + 0.2;
                const end   = (Math.PI * 2 / 3) * (seg + 1) - 0.2;
                ctx.beginPath();
                ctx.arc(0, 0, ringR, start, end);
                ctx.stroke();
            }
            ctx.shadowBlur = 0;
            ctx.restore();
        }

        // ── Orbes em voo ──
        if (this.gameManager.magnetoOrbs) {
            this.gameManager.magnetoOrbs.forEach(orb => {
                // Rastro
                orb.trail.forEach(p => {
                    if (p.life <= 0) return;
                    ctx.save();
                    ctx.globalAlpha = p.life * 0.4;
                    ctx.fillStyle   = 'rgba(190,190,220,0.8)';
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 6 * p.life, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                });
                // Orbe
                const grow = Math.min(1 + orb.distTraveled / 180, 2.8);
                const orbR = 10 * grow;
                ctx.save();
                ctx.shadowColor = 'rgba(200,200,255,0.9)';
                ctx.shadowBlur  = 18;
                const og = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orbR);
                og.addColorStop(0,   'rgba(255,255,255,1)');
                og.addColorStop(0.4, 'rgba(180,180,220,0.9)');
                og.addColorStop(1,   'rgba(80,80,120,0)');
                ctx.fillStyle = og;
                ctx.beginPath();
                ctx.arc(orb.x, orb.y, orbR, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
                ctx.restore();
            });
        }

        // ── HUD Bulwark ──
        if (rings > 0) {
            ctx.fillStyle   = 'rgba(200,200,220,0.9)';
            ctx.font        = 'bold 11px Arial';
            ctx.textAlign   = 'center';
            ctx.shadowColor = 'silver';
            ctx.shadowBlur  = 8;
            ctx.fillText(
                `🔩 BULWARK x${rings}  +${(rings * 12).toFixed(0)}% DMG`,
                cx,
                cy + this.height + 55
            );
            ctx.shadowBlur = 0;
        }

        ctx.restore();
    }

}

// ════════════════════════════════════════════════════════════════
// 📊 DADOS DOS BOSSES
// ════════════════════════════════════════════════════════════════
BigBad.bossData = {

    // ════════════════════════════════════════════
    // BOSS: NICK FURY
    // ════════════════════════════════════════════
    nickfury: {
        name: 'Nick Fury',
        imagePath: './assets_img/Nick_Fury.webp',
        backgroundImage: './assets_img/helicarrier_background.jpg',
        bossMusic: './assets_music/boss_theme.mp3',
        maxHp: 15000,
        moveSpeed: 80,
        attackCooldown: 2000,
        hasCamouflage: true,
        camoInterval: 15000,
        camoDuration: 5000,
        phaseThresholds: [0.66, 0.33],
        phases: [
            {
                availableAttacks: ['dualPistols', 'quinjetStrike'],
                attackCooldownMultiplier: 1,
                enrage: false
            },
            {
                availableAttacks: ['dualPistols', 'quinjetStrike', 'agentSwarm'],
                attackCooldownMultiplier: 0.8,
                enrage: false,
                spawnMinions: true,
                minionCount: 5,
                minionType: 'drone'
            },
            {
                availableAttacks: ['dualPistols', 'quinjetStrike', 'orbitalBombardment', 'commandZoneTrap'],
                attackCooldownMultiplier: 0.6,
                enrage: true
            }
        ],
        attacks: {
            dualPistols:         { damage: 35, count: 2 },
            quinjetStrike:        { damage: 80, radius: 120 },
            agentSwarm:           { agentCount: 3 },
            orbitalBombardment:   { missileCount: 5, missileDamage: 60, missileRadius: 100 },
            commandZoneTrap:      { radius: 150, duration: 5000, damage: 10, slow: 0.5 }
        },
        dialogues: {
            intro: "Você realmente achou que poderia derrotar a S.H.I.E.L.D.?",
            combat: [
                "Isso é tudo que vocês têm?",
                "S.H.I.E.L.D. nunca desiste!",
                "Vejo que precisam de mais treinamento...",
                "Impressionante... mas não o suficiente."
            ],
            phaseChange: [
                "Agora a luta começa de verdade!",
                "Vocês forçaram minha mão. Chamando reforços!",
                "Hora do protocolo final! 🚨"
            ],
            defeat: "Bom trabalho, agentes. Vocês... mereceram isso..."
        }
    },

    // ════════════════════════════════════════════
    // BOSS: BARÃO ZEMO
    // ════════════════════════════════════════════
    baronzemo: {
        name: 'Barão Zemo',
        imagePath: './assets_img/Baron_Zemo.jpg',
        maxHp: 28000,
        moveSpeed: 55,
        attackCooldown: 2200,
        phaseThresholds: [0.66, 0.33],
        phases: [
            {
                name: 'Leitura',
                availableAttacks: ['psyWarScan', 'troopWave', 'markHighValue'],
                attackCooldownMultiplier: 1,
                enrage: false,
            },
            {
                name: 'Contra-Ataque',
                availableAttacks: ['psyWarScan', 'ghostOrderPunish', 'masterSummon', 'focusFire'],
                attackCooldownMultiplier: 0.78,
                enrage: false,
                spawnMinions: true,
                minionCount: 4,
                minionType: 'soldado sokoviano',
            },
            {
                name: 'Domínio',
                availableAttacks: ['psyWarScan', 'ghostOrderPunish', 'masterSummon', 'focusFire', 'tacticalTrap', 'chainRupture'],
                attackCooldownMultiplier: 0.55,
                enrage: true,
            },
        ],
        attacks: {
            psyWarScan:       { damage: 0,  radius: 0    },
            troopWave:        { count: 3,   damage: 18   },
            markHighValue:    { damage: 25, duration: 5000 },
            ghostOrderPunish: { damage: 40, radius: 130  },
            masterSummon:     { damage: 0                },
            focusFire:        { damage: 55, count: 2     },
            tacticalTrap:     { damage: 12, radius: 140, duration: 5000 },
            chainRupture:     { damage: 70, radius: 90   },
        },
        dialogues: {
            intro: 'Interessante... já estou aprendendo seus padrões.',
            combat: [
                'Seu melhor Champion está descoberto.',
                'Previsível. Exatamente como esperava.',
                'Seus aliados serão meus próximos soldados.',
                'A Doutrina Zemo não falha.',
                'Cada movimento seu me diz mais sobre você.',
                'Já sei quem você vai sacrificar.',
            ],
            phaseChange: [
                'Fase de observação encerrada. Agora pago.',
                'Vocês me forçaram. Os Mestres do Mal entram em campo.',
                'Domínio total. Ninguém escapa do Plano Perfeito.',
            ],
            defeat: 'Impressionante... mas a guerra não acabou.',
        },
    },

    // ════════════════════════════════════════════
    // BOSS: MAGNETO
    // ════════════════════════════════════════════
    magneto: {
        name: 'Magneto',
        imagePath: './assets_img/Magneto.jpg',
        maxHp: 22000,
        moveSpeed: 50,
        attackCooldown: 2000,
        phaseThresholds: [0.66, 0.33],
        phases: [
            {
                name: 'Campo Magnético',
                availableAttacks: ['ironVolley', 'metallicCurtain', 'ironBulwark'],
                attackCooldownMultiplier: 1,
                enrage: false
            },
            {
                name: 'Soberania do Ferro',
                availableAttacks: ['ironVolley', 'metallicCurtain', 'ironBulwark', 'magneticPull'],
                attackCooldownMultiplier: 0.80,
                enrage: false,
                spawnMinions: true,
                minionCount: 4,
                minionType: 'sentinela'
            },
            {
                name: 'Colapso Total',
                availableAttacks: ['ironVolley', 'ironBulwark', 'magneticPull', 'fieldCollapse'],
                attackCooldownMultiplier: 0.60,
                enrage: true
            }
        ],
        attacks: {
            ironVolley:       { damage: 45,  count: 2         },
            metallicCurtain:  { duration: 2000, radius: 140   },
            ironBulwark:      { absorb: 100                   },
            magneticPull:     { damage: 20,  pullForce: 90    },
            fieldCollapse:    { damage: 90                    }
        },
        dialogues: {
            intro: "Homo sapiens... ainda dependem de metal. Isso os torna meus.",
            combat: [
                "Seu aço pertence a mim.",
                "Nenhuma arma forjada pode me tocar.",
                "O campo magnético é minha pele.",
                "Entrem no meu alcance... se tiverem coragem.",
                "Homo superior não recua."
            ],
            phaseChange: [
                "Soberania do ferro — fase dois.",
                "Sentinelas, servos do ferro — venham.",
                "O campo entra em colapso. Tudo que é metal obedece."
            ],
            defeat: "Impressionante... um dia... os mutantes prevalecerão."
        }
    },

};