// projectiles.js
// Define a classe base Projectile e subclasses para cada tipo de projétil.
import { Champion } from './champions.js';
/**
* Classe base para todos os projéteis no jogo.
*/
export class Projectile {
    constructor(x, y, targetX, targetY, speed, damage, owner, type, radiusCollision = 10, gameManagerInstance) {
        this.id = Date.now() + Math.random();
        this.x = x;
        this.y = y;
        this.targetX = targetX;
        this.targetY = targetY;
        this.speed = speed;
        this.damage = damage;
        this.owner = owner;
        this.type = type;
        this.radiusCollision = radiusCollision;
        this.isDestroyed = false;
        this.hitEnemies = [];
        this.gameManager = gameManagerInstance;

        // Propriedades para efeitos e comportamentos específicos
        this.stunDuration = 0;
        this.poisonDamagePerTick = 0;
        this.poisonDuration = 0;
        this.poisonTickRate = 0;
        this.slowFactor = 0;
        this.slowDuration = 0;
        this.bleedDamagePerTick = 0;
        this.bleedDuration = 0;
        this.disarmDuration = 0;
        this.confuseDuration = 0;

        this.explosionRadius = 0;
        this.explosionDamage = 0;

        this.isPiercing = false;
        this.piercingCount = 0;

        this.isReturning = false;
        this.currentTarget = null;

        this.halfHpOnHit = false;
        this.poisonChance = 0;
        this.stunChance = 0;

        this.rotation = Math.random() * Math.PI * 2;
    }

    update(deltaTime) {
        const distanceToTarget = Math.hypot(this.targetX - this.x, this.targetY - this.y);
        const moveAmount = this.speed * (deltaTime / 1000);

        if (distanceToTarget <= moveAmount) {
            this.x = this.targetX;
            this.y = this.targetY;

            if (!this.isPiercing && this.type !== 'mjolnirProjectile' &&
                this.type !== 'capShieldProjectile' && this.explosionRadius === 0) {
                this.isDestroyed = true;
            }
        } else {
            const angle = Math.atan2(this.targetY - this.y, this.targetX - this.x);
            this.x += Math.cos(angle) * moveAmount;
            this.y += Math.sin(angle) * moveAmount;
        }

        if (this.type === 'mjolnirProjectile' || this.type === 'capShieldProjectile') {
            this.rotation += 0.3 * (deltaTime / (1000 / 60));
        }
    }

    draw(ctx, mjolnirImage, capShieldImage, usagentShieldImage, wandaIllusionImage) {
        ctx.save();
        ctx.translate(this.x, this.y);

        switch (this.type) {
            case 'laser':
            case 'droneLaserProjectile':
                ctx.fillStyle = this.color || 'red';
                ctx.beginPath();
                ctx.arc(0, 0, this.radiusCollision, 0, Math.PI * 2);
                ctx.fill();
                break;

            case 'repulsor':
                // O draw é feito pela própria classe RepulsorProjectile,
                // mas se cair aqui por fallback:
                ctx.fillStyle = '#00aaff';
                ctx.shadowColor = '#00ccff';
                ctx.shadowBlur = 12;
                ctx.beginPath();
                ctx.arc(0, 0, this.radiusCollision, 0, Math.PI * 2);
                ctx.fill();
                break;

            case 'mjolnirProjectile':
                if (mjolnirImage && mjolnirImage.complete) {
                    ctx.rotate(this.rotation);
                    ctx.drawImage(mjolnirImage, -this.radiusCollision, -this.radiusCollision,
                        this.radiusCollision * 2, this.radiusCollision * 2);
                } else {
                    ctx.fillStyle = 'silver';
                    ctx.beginPath();
                    ctx.arc(0, 0, this.radiusCollision, 0, Math.PI * 2);
                    ctx.fill();
                }
                break;

            case 'hawkeyeArrow':
                ctx.strokeStyle = 'brown';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-10, 0);
                ctx.lineTo(10, 0);
                ctx.stroke();
                break;

            case 'capShieldProjectile':
                if (capShieldImage && capShieldImage.complete) {
                    ctx.rotate(this.rotation);
                    ctx.drawImage(capShieldImage, -this.radiusCollision, -this.radiusCollision,
                        this.radiusCollision * 2, this.radiusCollision * 2);
                } else {
                    ctx.fillStyle = 'red';
                    ctx.beginPath();
                    ctx.arc(0, 0, this.radiusCollision, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = 'white';
                    ctx.beginPath();
                    ctx.arc(0, 0, this.radiusCollision * 0.7, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = 'red';
                    ctx.beginPath();
                    ctx.arc(0, 0, this.radiusCollision * 0.4, 0, Math.PI * 2);
                    ctx.fill();
                }
                break;

            case 'lokiPoisonDagger':
                ctx.fillStyle = this.color || 'purple';
                ctx.beginPath();
                ctx.arc(0, 0, this.radiusCollision, 0, Math.PI * 2);
                ctx.fill();
                break;

            case 'usagentBullet':
                if (usagentShieldImage && usagentShieldImage.complete) {
                    ctx.drawImage(usagentShieldImage, -this.radiusCollision, -this.radiusCollision,
                        this.radiusCollision * 2, this.radiusCollision * 2);
                } else {
                    ctx.fillStyle = 'silver';
                    ctx.beginPath();
                    ctx.arc(0, 0, this.radiusCollision, 0, Math.PI * 2);
                    ctx.fill();
                }
                break;


            case 'wandaIllusionPulse':
                if (wandaIllusionImage && wandaIllusionImage.complete) {
                    ctx.save();
                    const pulseAlpha = 0.6 + Math.sin(Date.now() / 150) * 0.2;
                    ctx.globalAlpha = pulseAlpha;
                    ctx.drawImage(wandaIllusionImage, -this.radiusCollision * 1.5, -this.radiusCollision * 1.5,
                        this.radiusCollision * 3, this.radiusCollision * 3);
                    ctx.restore();
                } else {
                    ctx.fillStyle = 'fuchsia';
                    ctx.beginPath();
                    ctx.arc(0, 0, this.radiusCollision, 0, Math.PI * 2);
                    ctx.fill();
                }
                break;

            case 'diamondShardProjectile':
                ctx.fillStyle = 'aqua';
                ctx.beginPath();
                ctx.moveTo(0, -this.radiusCollision);
                ctx.lineTo(this.radiusCollision * 0.866, this.radiusCollision * 0.5);
                ctx.lineTo(-this.radiusCollision * 0.866, this.radiusCollision * 0.5);
                ctx.closePath();
                ctx.fill();
                break;

            case 'captainMarvelMissile':
                ctx.fillStyle = 'orange';
                ctx.beginPath();
                ctx.arc(0, 0, this.radiusCollision, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(255, 165, 0, 0.7)';
                ctx.beginPath();
                ctx.moveTo(0, this.radiusCollision);
                ctx.lineTo(-this.radiusCollision * 0.8, this.radiusCollision * 2);
                ctx.lineTo(this.radiusCollision * 0.8, this.radiusCollision * 2);
                ctx.closePath();
                ctx.fill();
                break;

            case 'lokiCloneProjectile':
                ctx.fillStyle = 'rgba(180, 50, 255, 0.9)';
                ctx.shadowColor = 'rgba(200, 80, 255, 1)';
                ctx.shadowBlur = 12;
                ctx.beginPath();
                ctx.arc(0, 0, 7, 0, Math.PI * 2);
                ctx.fill();
                // Anel externo roxo
                ctx.strokeStyle = 'rgba(255, 180, 255, 0.7)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, 11, 0, Math.PI * 2);
                ctx.stroke();
                ctx.shadowBlur = 0;
                break;

            default:
                ctx.fillStyle = 'grey';
                ctx.beginPath();
                ctx.arc(0, 0, this.radiusCollision, 0, Math.PI * 2);
                ctx.fill();
                break;
        }

        ctx.restore();
    }
}

export class LaserProjectile extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, ownerId, gameManagerInstance, color = 'red') {
        super(x, y, targetX, targetY, speed, damage, ownerId, 'laser', 5, gameManagerInstance);
        this.color = color;
    }
}

export class MjolnirProjectile extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, owner, gameManagerInstance) {
        super(x, y, targetX, targetY, speed, damage, owner, 'mjolnirProjectile', 15, gameManagerInstance);
        this.isReturning = false;
        this.hasHitOnce = false;
        this.rotationSpeed = 0.3;
    }

    // MjolnirProjectile - CORREÇÃO COMPLETA
    update(deltaTime) {
        if (this.isReturning) {
            if (this.owner && !this.owner.isDestroyed) {
                this.targetX = this.owner.getCenterX();
                this.targetY = this.owner.getCenterY();
            } else {
                this.isDestroyed = true;
                if (this.owner && this.owner.isMjolnirActive !== undefined) {
                    this.owner.isMjolnirActive = false;
                }
                return;
            }

            const distToOwner = Math.hypot(this.targetX - this.x, this.targetY - this.y);
            const moveAmount = this.speed * (deltaTime / 1000);

            // ⭐ CORREÇÃO: Só considera "chegou" se está REALMENTE perto (menos de 30 pixels)
            if (distToOwner <= 70) {
                this.isDestroyed = true;
                if (this.owner && this.owner.isMjolnirActive !== undefined) {
                    this.owner.isMjolnirActive = false;
                    console.log('✅ Mjolnir retornou');
                }
            } else {
                const angle = Math.atan2(this.targetY - this.y, this.targetX - this.x);
                this.x += Math.cos(angle) * moveAmount;
                this.y += Math.sin(angle) * moveAmount;
            }
            this.rotation += this.rotationSpeed * (deltaTime / (1000 / 60));
            return;
        }

        // Movimento de IDA
        const distanceToCurrentTarget = Math.hypot(this.targetX - this.x, this.targetY - this.y);
        const moveAmount = this.speed * (deltaTime / 1000);
        //console.log('distanceToCurrentTarget: '+ distanceToCurrentTarget +'\nmoveAmount: ' + moveAmount)

        if (distanceToCurrentTarget <= 70) {
            this.x = this.targetX;
            this.y = this.targetY;

            if (!this.hasHitOnce) {
                let closestEnemy = null;
                let minDistance = this.radiusCollision + 20;

                // ✅ FIX: inclui boss como alvo do Mjolnir
                const mjolnirTargets = [...this.gameManager.enemies];
                if (this.gameManager.isBossFight && this.gameManager.currentBoss && !this.gameManager.currentBoss.isDead) {
                    mjolnirTargets.push(this.gameManager.currentBoss);
                }
                for (const enemy of mjolnirTargets) {
                    const distToEnemy = Math.hypot(this.x - enemy.getCenterX(), this.y - enemy.getCenterY());
                    if (distToEnemy < minDistance && !this.hitEnemies.includes(enemy.id)) {
                        minDistance = distToEnemy;
                        closestEnemy = enemy;
                    }
                }

                if (closestEnemy) {
                    closestEnemy.takeDamage(this.damage, this.owner);
                    this.hasHitOnce = true;
                    this.hitEnemies.push(closestEnemy.id);
                }
                this.isReturning = true;
            } else {
                this.isReturning = true;
            }
        } else {
            const angle = Math.atan2(this.targetY - this.y, this.targetX - this.x);
            this.x += Math.cos(angle) * moveAmount;
            this.y += Math.sin(angle) * moveAmount;
        }
        this.rotation += this.rotationSpeed * (deltaTime / (1000 / 60));
    }
}

export class HawkeyeArrow extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, owner, arrowType, gameManagerInstance) {
        super(x, y, targetX, targetY, speed, damage, owner, 'hawkeyeArrow', 10, gameManagerInstance);
        this.arrowType = arrowType;
        this.spawnTime = Date.now();
        this.lifespan  = 3000;
        this.angle     = Math.atan2(targetY - y, targetX - x);
 
        // Trail de partículas (todas as flechas)
        this.trail = [];
        this.trailMax = 8;
 
        switch (arrowType) {
 
            // ── CHOQUE: Arco de Sobrecarga ──────────────────────
            case 'shock':
                this.stunChance    = 0.7;
                this.stunDuration  = 1000;
                this.color         = '#ccaaff';
                this.chainCount    = 3;         // saltos em cadeia
                this.chainDamageMult = 1.15;    // cada salto aumenta dano
                this.chargeLevel   = 0;         // inimigos acumulam energia
                this.chargeLimit   = 3;         // explodem na 3ª carga
                break;
 
            // ── GELO: Zero Absoluto ─────────────────────────────
            case 'ice':
                this.freezeChance     = 0.5;
                this.freezeDuration   = 2500;
                this.color            = '#aaddff';
                this.slowFactor       = 0.55;   // slow inicial
                this.freezeStacks     = 0;      // acumula por inimigo
                this.critBonusOnFreeze = 1.5;   // +50% dano em congelados
                break;
 
            // ── VENENO: Névoa Neurotóxica ───────────────────────
            case 'poison':
                this.poisonDuration      = 5000;
                this.poisonTickRate      = 500;  // era 20ms (50x/s) → agora 500ms (2x/s)
                this.poisonDamagePerTick = 3;
                this.color               = '#00cc44';
                this.spreadRadius        = 70;  // contamina próximos
                this.spreadChance        = 0.4;
                break;
 
            // ── EXPLOSIVA: Carga de Implosão ────────────────────
            case 'explosive':
                this.explosionRadius = 70;
                this.explosionDamage = 50;
                this.color           = '#ff8800';
                this.implosionRadius = 90;  // raio de sucção antes da explosão
                this.implosionForce  = 80;  // força de puxão
                this.implosionDelay  = 400; // ms antes de explodir
                break;
 
            default:
                this.color = '#8B4513';
                break;
        }
    }
 
    update(deltaTime) {
        // Salva rastro
        this.trail.push({ x: this.x, y: this.y, t: Date.now() });
        if (this.trail.length > this.trailMax) this.trail.shift();
 
        const distanceToTarget = Math.hypot(this.targetX - this.x, this.targetY - this.y);
        const moveAmount = this.speed * (deltaTime / 1000);
 
        if (distanceToTarget <= moveAmount) {
            this.x = this.targetX;
            this.y = this.targetY;
 
            if (!this.hasHitOnce) {
                let closestEnemy = null;
                let minDist = this.radiusCollision + 20;
                // ✅ FIX: inclui boss como alvo da flecha
                const arrowTargets = [...this.gameManager.enemies];
                if (this.gameManager.isBossFight && this.gameManager.currentBoss && !this.gameManager.currentBoss.isDead) {
                    arrowTargets.push(this.gameManager.currentBoss);
                }
                for (const enemy of arrowTargets) {
                    const d = Math.hypot(this.x - enemy.getCenterX(), this.y - enemy.getCenterY());
                    if (d < minDist && !this.hitEnemies.includes(enemy.id)) {
                        minDist = d;
                        closestEnemy = enemy;
                    }
                }
                if (closestEnemy) {
                    closestEnemy.takeDamage(this.damage, this.owner);
                    this.hitEnemies.push(closestEnemy.id);
                    this.hasHitOnce = true;
                    this.onHit(closestEnemy, this.gameManager);
                }
            }
            this.isDestroyed = true;
        } else {
            const a = Math.atan2(this.targetY - this.y, this.targetX - this.x);
            this.x += Math.cos(a) * moveAmount;
            this.y += Math.sin(a) * moveAmount;
            this.angle = a;
        }
    }
 
    draw(ctx) {
        const now   = Date.now();
        const pulse = 0.5 + 0.5 * Math.sin(now / 80);
        const pulse2= 0.5 + 0.5 * Math.sin(now / 40);

        ctx.save();

        // ══════════════════════════════════════════════
        // RASTRO — cada tipo tem cor e forma únicos
        // ══════════════════════════════════════════════
        for (let i = 1; i < this.trail.length; i++) {
            const pt   = this.trail[i];
            const frac = i / this.trail.length;
            const age  = (now - pt.t) / 200;
            const a    = Math.max(0, (1 - age) * frac * 0.75);
            if (a <= 0) continue;

            ctx.globalAlpha = a;

            if (this.arrowType === 'explosive') {
                // Rastro de chamas — oval laranja/vermelho decrescente
                const r = frac * 6;
                const g2 = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, r);
                g2.addColorStop(0,   `rgba(255,200,60,${a})`);
                g2.addColorStop(0.5, `rgba(220,80,0,${a * 0.8})`);
                g2.addColorStop(1,   `rgba(80,10,0,0)`);
                ctx.fillStyle   = g2;
                ctx.shadowColor = '#FF5500';
                ctx.shadowBlur  = 8 * frac;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
                ctx.fill();

            } else if (this.arrowType === 'shock') {
                // Rastro elétrico — segmentos quebrados roxo/azul
                if (i > 1) {
                    const prev = this.trail[i - 1];
                    const jitter = 3 * (1 - frac);
                    ctx.strokeStyle = `rgba(${180 + Math.floor(frac*75)},120,255,${a})`;
                    ctx.lineWidth   = 1.5 * frac;
                    ctx.shadowColor = '#9933FF';
                    ctx.shadowBlur  = 10 * frac;
                    ctx.beginPath();
                    ctx.moveTo(prev.x + (Math.random()-0.5)*jitter, prev.y + (Math.random()-0.5)*jitter);
                    ctx.lineTo(pt.x   + (Math.random()-0.5)*jitter, pt.y   + (Math.random()-0.5)*jitter);
                    ctx.stroke();
                }

            } else if (this.arrowType === 'ice') {
                // Rastro de cristais — hexágonos pequenos azul-gelo
                const r2 = frac * 4;
                ctx.strokeStyle = `rgba(180,230,255,${a * 0.9})`;
                ctx.lineWidth   = 0.8;
                ctx.shadowColor = '#AADDFF';
                ctx.shadowBlur  = 6;
                ctx.beginPath();
                for (let h = 0; h < 6; h++) {
                    const ha = (h / 6) * Math.PI * 2;
                    const hx = pt.x + Math.cos(ha) * r2;
                    const hy = pt.y + Math.sin(ha) * r2;
                    h === 0 ? ctx.moveTo(hx, hy) : ctx.lineTo(hx, hy);
                }
                ctx.closePath();
                ctx.stroke();

            } else if (this.arrowType === 'poison') {
                // Rastro de gás — bolhas verdes translúcidas flutuando
                const r3 = frac * 5 + Math.sin(i * 1.7) * 2;
                ctx.fillStyle   = `rgba(0,${Math.floor(150 + frac*80)},40,${a * 0.6})`;
                ctx.shadowColor = '#00FF44';
                ctx.shadowBlur  = 8;
                ctx.beginPath();
                ctx.arc(pt.x + Math.sin(i * 2.5) * 4, pt.y - frac * 3, r3, 0, Math.PI * 2);
                ctx.fill();

            } else {
                // Standard — rastro marrom simples
                ctx.fillStyle   = `rgba(139,69,16,${a * 0.7})`;
                ctx.shadowColor = '#8B4510';
                ctx.shadowBlur  = 3;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, frac * 2.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // ══════════════════════════════════════════════
        // CORPO DA FLECHA — rotacionado na direção do voo
        // ══════════════════════════════════════════════
        ctx.globalAlpha = 1;
        ctx.shadowBlur  = 0;
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // ── FLECHA EXPLOSIVA ─────────────────────────────────────────
        if (this.arrowType === 'explosive') {
            // Haste larga, escura, com marcas de carbono
            ctx.strokeStyle = '#3A1A00';
            ctx.lineWidth   = 3.5;
            ctx.lineCap     = 'round';
            ctx.shadowColor = '#FF4400';
            ctx.shadowBlur  = 8;
            ctx.beginPath();
            ctx.moveTo(-16, 0);
            ctx.lineTo(10, 0);
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Bandas de carbono na haste
            for (let b = 0; b < 3; b++) {
                const bx = -12 + b * 6;
                ctx.strokeStyle = 'rgba(255,120,0,0.5)';
                ctx.lineWidth   = 1;
                ctx.beginPath();
                ctx.moveTo(bx, -2); ctx.lineTo(bx, 2);
                ctx.stroke();
            }

            // Ogiva triangular laranja incandescente
            ctx.shadowColor = '#FF6600';
            ctx.shadowBlur  = 14 + pulse * 6;
            const explosiveHead = ctx.createLinearGradient(8, -6, 18, 0);
            explosiveHead.addColorStop(0, '#FF8800');
            explosiveHead.addColorStop(0.5, '#FF4400');
            explosiveHead.addColorStop(1, '#CC2200');
            ctx.fillStyle = explosiveHead;
            ctx.beginPath();
            ctx.moveTo(18,  0);
            ctx.lineTo(8,  -6);
            ctx.lineTo(10, -1);
            ctx.lineTo(8,   6);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#FFCC00';
            ctx.lineWidth   = 0.8;
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Esfera de implosão na ponta pulsante
            const expGrad = ctx.createRadialGradient(14, 0, 0, 14, 0, 8 + pulse * 3);
            expGrad.addColorStop(0,   `rgba(255,240,100,${0.7 + pulse * 0.3})`);
            expGrad.addColorStop(0.4, `rgba(255,100,0,0.7)`);
            expGrad.addColorStop(1,   `rgba(100,20,0,0)`);
            ctx.fillStyle   = expGrad;
            ctx.shadowColor = '#FF6600';
            ctx.shadowBlur  = 18 * pulse;
            ctx.beginPath();
            ctx.arc(14, 0, 7 + pulse * 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;

            // Empenas metálicas largas
            ctx.strokeStyle = '#882200';
            ctx.lineWidth   = 2;
            ctx.lineCap     = 'square';
            ctx.beginPath();
            ctx.moveTo(-14,  0); ctx.lineTo(-20, -7);
            ctx.moveTo(-14,  0); ctx.lineTo(-20,  7);
            ctx.moveTo(-11,  0); ctx.lineTo(-16, -5);
            ctx.moveTo(-11,  0); ctx.lineTo(-16,  5);
            ctx.stroke();

        // ── FLECHA DE CHOQUE ─────────────────────────────────────────
        } else if (this.arrowType === 'shock') {
            // Haste roxa translúcida (tubo de plasma)
            const shockHaste = ctx.createLinearGradient(-16, -2, -16, 2);
            shockHaste.addColorStop(0, '#220044');
            shockHaste.addColorStop(0.5, '#7733CC');
            shockHaste.addColorStop(1, '#220044');
            ctx.strokeStyle = shockHaste;
            ctx.lineWidth   = 3;
            ctx.shadowColor = '#9933FF';
            ctx.shadowBlur  = 10;
            ctx.beginPath();
            ctx.moveTo(-16, 0);
            ctx.lineTo(12, 0);
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Arcos elétricos ao longo da haste
            ctx.strokeStyle = `rgba(200,160,255,${0.4 + pulse2 * 0.5})`;
            ctx.lineWidth   = 0.8;
            ctx.shadowColor = '#CC99FF';
            ctx.shadowBlur  = 8;
            for (let arc = 0; arc < 4; arc++) {
                const ax = -12 + arc * 7;
                const jy = (Math.random() - 0.5) * 5;
                ctx.beginPath();
                ctx.moveTo(ax, 0);
                ctx.quadraticCurveTo(ax + 2, jy, ax + 4, 0);
                ctx.stroke();
            }
            ctx.shadowBlur = 0;

            // Ponta em Y — garfo elétrico
            ctx.strokeStyle = '#DDAAFF';
            ctx.lineWidth   = 2;
            ctx.shadowColor = '#9900FF';
            ctx.shadowBlur  = 14 + pulse * 8;
            ctx.beginPath();
            ctx.moveTo(12,  0); ctx.lineTo(18, -5);
            ctx.moveTo(12,  0); ctx.lineTo(18,  5);
            ctx.moveTo(12,  0); ctx.lineTo(20,  0);
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Orbe elétrico na ponta
            const shockOrb = ctx.createRadialGradient(18, 0, 0, 18, 0, 7 + pulse * 3);
            shockOrb.addColorStop(0,   `rgba(255,255,255,${0.8 + pulse * 0.2})`);
            shockOrb.addColorStop(0.3, `rgba(180,100,255,0.8)`);
            shockOrb.addColorStop(1,   `rgba(80,0,180,0)`);
            ctx.fillStyle   = shockOrb;
            ctx.shadowColor = '#9933FF';
            ctx.shadowBlur  = 20 * pulse;
            ctx.beginPath();
            ctx.arc(18, 0, 5 + pulse * 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;

            // Empenas finas, luminosas
            ctx.strokeStyle = `rgba(180,100,255,${0.7 + pulse * 0.3})`;
            ctx.lineWidth   = 1.5;
            ctx.beginPath();
            ctx.moveTo(-16, 0); ctx.lineTo(-20, -4);
            ctx.moveTo(-16, 0); ctx.lineTo(-20,  4);
            ctx.stroke();

        // ── FLECHA DE GELO ───────────────────────────────────────────
        } else if (this.arrowType === 'ice') {
            // Haste de cristal azul transparente
            const iceHaste = ctx.createLinearGradient(-16, -2, 16, 2);
            iceHaste.addColorStop(0,   'rgba(140,210,255,0.5)');
            iceHaste.addColorStop(0.5, 'rgba(220,245,255,0.9)');
            iceHaste.addColorStop(1,   'rgba(100,180,240,0.6)');
            ctx.strokeStyle = iceHaste;
            ctx.lineWidth   = 3;
            ctx.shadowColor = '#88CCFF';
            ctx.shadowBlur  = 12;
            ctx.beginPath();
            ctx.moveTo(-16, 0);
            ctx.lineTo(12, 0);
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Cristais brotando da haste
            const crystalPositions = [-10, -4, 2, 8];
            crystalPositions.forEach((cx2, ci) => {
                const side = ci % 2 === 0 ? -1 : 1;
                const h2   = 3 + (ci % 3);
                ctx.strokeStyle = `rgba(200,240,255,${0.6 + pulse * 0.3})`;
                ctx.lineWidth   = 1;
                ctx.shadowColor = '#AADDFF';
                ctx.shadowBlur  = 6;
                ctx.beginPath();
                ctx.moveTo(cx2,  0);
                ctx.lineTo(cx2 - 1, side * h2);
                ctx.lineTo(cx2 + 2, side * h2 * 0.6);
                ctx.closePath();
                ctx.stroke();
            });
            ctx.shadowBlur = 0;

            // Ponta de lança de gelo facetada
            ctx.shadowColor = '#CCEEFF';
            ctx.shadowBlur  = 16 + pulse * 8;
            const iceHead = ctx.createLinearGradient(10, -7, 20, 0);
            iceHead.addColorStop(0,   'rgba(220,245,255,0.95)');
            iceHead.addColorStop(0.4, 'rgba(140,210,255,0.85)');
            iceHead.addColorStop(1,   'rgba(80,160,220,0.7)');
            ctx.fillStyle = iceHead;
            ctx.beginPath();
            ctx.moveTo(22,  0);
            ctx.lineTo(12, -7);
            ctx.lineTo(14, -2);
            ctx.lineTo(14,  2);
            ctx.lineTo(12,  7);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.9)';
            ctx.lineWidth   = 0.8;
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Partículas de gelo flutuando ao redor
            for (let ice = 0; ice < 3; ice++) {
                const ia = (ice / 3) * Math.PI * 2 + now / 600;
                const ir = 9 + Math.sin(now / 300 + ice) * 3;
                ctx.fillStyle   = `rgba(200,240,255,${0.4 + pulse * 0.3})`;
                ctx.shadowColor = '#AADDFF';
                ctx.shadowBlur  = 8;
                ctx.beginPath();
                ctx.arc(Math.cos(ia) * ir, Math.sin(ia) * ir, 1.5, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.shadowBlur = 0;

            // Empenas hexagonais
            const empX = -16;
            ctx.strokeStyle = 'rgba(180,230,255,0.8)';
            ctx.lineWidth   = 1.5;
            ctx.beginPath();
            ctx.moveTo(empX,  0); ctx.lineTo(empX - 3, -5);
            ctx.moveTo(empX,  0); ctx.lineTo(empX - 3,  5);
            ctx.moveTo(empX,  0); ctx.lineTo(empX - 6, -3);
            ctx.moveTo(empX,  0); ctx.lineTo(empX - 6,  3);
            ctx.stroke();

        // ── FLECHA DE VENENO ─────────────────────────────────────────
        } else if (this.arrowType === 'poison') {
            // Haste verde-escura com tubos de soro
            ctx.strokeStyle = '#1A4A10';
            ctx.lineWidth   = 3;
            ctx.lineCap     = 'round';
            ctx.shadowColor = '#00CC44';
            ctx.shadowBlur  = 6;
            ctx.beginPath();
            ctx.moveTo(-16, 0);
            ctx.lineTo(10, 0);
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Tubo de veneno ao longo da haste
            ctx.strokeStyle = `rgba(0,${Math.floor(180 + pulse * 60)},50,0.7)`;
            ctx.lineWidth   = 1.2;
            ctx.setLineDash([3, 4]);
            ctx.beginPath();
            ctx.moveTo(-13, -1);
            ctx.lineTo(8, -1);
            ctx.stroke();
            ctx.setLineDash([]);

            // Seringa/ponta com gotícula
            ctx.shadowColor = '#00FF44';
            ctx.shadowBlur  = 10 + pulse * 6;
            ctx.strokeStyle = '#44CC44';
            ctx.lineWidth   = 1.8;
            ctx.beginPath();
            ctx.moveTo(10,  0); ctx.lineTo(20,  0); // cano
            ctx.moveTo(10, -3); ctx.lineTo(10,   3); // base cilindro
            ctx.moveTo(18,  0); ctx.lineTo(15,  -3); // ponta
            ctx.moveTo(18,  0); ctx.lineTo(15,   3);
            ctx.stroke();

            // Gotícula escorrendo da ponta
            const dropSize = 3 + pulse * 2;
            const poisonDrop = ctx.createRadialGradient(21, 2, 0, 21, 2, dropSize);
            poisonDrop.addColorStop(0,   `rgba(120,255,100,${0.7 + pulse * 0.3})`);
            poisonDrop.addColorStop(0.5, `rgba(0,180,40,0.8)`);
            poisonDrop.addColorStop(1,   `rgba(0,80,10,0)`);
            ctx.fillStyle   = poisonDrop;
            ctx.beginPath();
            ctx.ellipse(21, 2, dropSize * 0.6, dropSize, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;

            // Bolhas de gás subindo ao redor da haste
            for (let bub = 0; bub < 4; bub++) {
                const bt = (now / 400 + bub * 0.9) % 1;
                const bx = -14 + bub * 6 + bt * 2;
                const by = Math.sin(now / 200 + bub) * 2 - bt * 6;
                const br = 1.5 + bt * 2;
                ctx.globalAlpha = (1 - bt) * 0.7;
                ctx.fillStyle   = `rgba(80,255,80,0.6)`;
                ctx.shadowColor = '#00FF44';
                ctx.shadowBlur  = 6;
                ctx.beginPath();
                ctx.arc(bx, by, br, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.shadowBlur  = 0;

            // Empenas bionaturais (2 folhas)
            ctx.fillStyle   = 'rgba(0,120,20,0.8)';
            ctx.strokeStyle = 'rgba(0,200,50,0.6)';
            ctx.lineWidth   = 0.8;
            ctx.beginPath();
            ctx.moveTo(-16,  0); ctx.quadraticCurveTo(-19, -5, -22, -2);
            ctx.quadraticCurveTo(-19, -1, -16,  0); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-16,  0); ctx.quadraticCurveTo(-19,  5, -22,  2);
            ctx.quadraticCurveTo(-19,  1, -16,  0); ctx.closePath();
            ctx.fill(); ctx.stroke();

        // ── FLECHA PADRÃO (standard / triple) ──────────────────────
        } else {
            // Haste madeira com verniz
            const woodGrad = ctx.createLinearGradient(-16, -2, 16, 2);
            woodGrad.addColorStop(0,   '#4A2008');
            woodGrad.addColorStop(0.3, '#8B5010');
            woodGrad.addColorStop(0.7, '#6B3A0C');
            woodGrad.addColorStop(1,   '#3A1806');
            ctx.strokeStyle = woodGrad;
            ctx.lineWidth   = 2.8;
            ctx.lineCap     = 'round';
            ctx.beginPath();
            ctx.moveTo(-14, 0);
            ctx.lineTo(11, 0);
            ctx.stroke();

            // Reforço central (envoltório de corda)
            ctx.strokeStyle = 'rgba(200,150,80,0.6)';
            ctx.lineWidth   = 1;
            ctx.setLineDash([1, 2]);
            ctx.beginPath();
            ctx.moveTo(-4, -2); ctx.lineTo(-4, 2);
            ctx.moveTo(-1, -2); ctx.lineTo(-1, 2);
            ctx.moveTo( 2, -2); ctx.lineTo( 2, 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Ponta de aço broadhead (3 lâminas)
            ctx.shadowColor = '#CCCCCC';
            ctx.shadowBlur  = 8;
            ctx.fillStyle   = '#B0B0B0';
            ctx.strokeStyle = '#E8E8E8';
            ctx.lineWidth   = 0.8;
            // Lâmina central
            ctx.beginPath();
            ctx.moveTo(20,  0); ctx.lineTo(10, -2); ctx.lineTo(11, 0); ctx.lineTo(10, 2);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // Lâminas laterais
            ctx.fillStyle   = '#999999';
            ctx.beginPath();
            ctx.moveTo(14,  0); ctx.lineTo(11, -5); ctx.lineTo(10, -2);
            ctx.closePath(); ctx.fill();
            ctx.beginPath();
            ctx.moveTo(14,  0); ctx.lineTo(11,  5); ctx.lineTo(10,  2);
            ctx.closePath(); ctx.fill();
            ctx.shadowBlur = 0;

            // Empenas (3 penas: cima, baixo, lado)
            ctx.fillStyle   = '#8B0000';
            ctx.strokeStyle = '#CC2200';
            ctx.lineWidth   = 0.8;
            // Pena superior
            ctx.beginPath();
            ctx.moveTo(-14,  0); ctx.quadraticCurveTo(-17, -5, -21, -4);
            ctx.quadraticCurveTo(-18, -1, -14,  0); ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Pena inferior
            ctx.beginPath();
            ctx.moveTo(-14,  0); ctx.quadraticCurveTo(-17,  5, -21,  4);
            ctx.quadraticCurveTo(-18,  1, -14,  0); ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Pena do meio (branca, mais curta)
            ctx.fillStyle   = '#FFFFFF';
            ctx.strokeStyle = '#DDDDDD';
            ctx.beginPath();
            ctx.moveTo(-14,  0); ctx.quadraticCurveTo(-16, -2, -19, -1);
            ctx.quadraticCurveTo(-17, 0, -14, 0); ctx.closePath();
            ctx.fill(); ctx.stroke();
        }

        ctx.restore();
    }
 
    onHit(enemy, gameManager) {
 
        // ── EXPLOSIVA: Implosão → Explosão ───────────────────
        if (this.arrowType === 'explosive') {
            // Puxa inimigos primeiro
            gameManager.enemies.forEach(e => {
                const dx   = this.x - e.getCenterX();
                const dy   = this.y - e.getCenterY();
                const dist = Math.hypot(dx, dy);
                if (dist < this.implosionRadius && dist > 0) {
                    const force = (1 - dist / this.implosionRadius) * this.implosionForce;
                    e.x += (dx / dist) * force;
                    e.y += (dy / dist) * force;
                }
            });
 
            // Visual de implosão (esfera sendo sugada)
            gameManager.effects.push(new gameManager.ImplosionSuckEffect(
                this.x, this.y, this.implosionRadius
            ));
 
            // Explosão após delay
            setTimeout(() => {
                if (!gameManager) return;
                const isSonicMarked = enemy._sonicMarked;
 
                gameManager.enemies.forEach(e => {
                    const dist = Math.hypot(this.x - e.getCenterX(), this.y - e.getCenterY());
                    const radius = isSonicMarked ? this.explosionRadius * 2 : this.explosionRadius;
                    if (dist < radius) {
                        const falloff = 1 - dist / radius * 0.5;
                        e.takeDamage(this.explosionDamage * falloff, this.owner);
                        // Knockback pra fora
                        const a = Math.atan2(e.getCenterY() - this.y, e.getCenterX() - this.x);
                        e.x += Math.cos(a) * 30;
                        e.y += Math.sin(a) * 30;
                    }
                });
 
                gameManager.effects.push(new gameManager.RedHulkExplosionEffect(
                    this.x, this.y,
                    isSonicMarked ? this.explosionRadius * 2 : this.explosionRadius,
                    400, '#ff6600'
                ));
            }, this.implosionDelay);
        }
 
        // ── CHOQUE: Arco em cadeia crescente ─────────────────
        else if (this.arrowType === 'shock') {
            let currentTarget = enemy;
            let currentDamage = this.damage;
            const hitIds = [enemy.id];
 
            for (let i = 0; i < this.chainCount; i++) {
                let nextTarget = null, minDist = 120;
                gameManager.enemies.forEach(e => {
                    if (hitIds.includes(e.id) || e.hp <= 0) return;
                    const d = Math.hypot(currentTarget.getCenterX() - e.getCenterX(), currentTarget.getCenterY() - e.getCenterY());
                    if (d < minDist) { minDist = d; nextTarget = e; }
                });
                if (!nextTarget) break;
 
                currentDamage *= this.chainDamageMult;
                nextTarget.takeDamage(currentDamage, this.owner);
                hitIds.push(nextTarget.id);
 
                // Acumula carga elétrica
                nextTarget._electricCharge = (nextTarget._electricCharge || 0) + 1;
                if (nextTarget._electricCharge >= this.chargeLimit) {
                    nextTarget._electricCharge = 0;
                    nextTarget.takeDamage(currentDamage * 1.5, this.owner);
                    gameManager.effects.push(new gameManager.USAgentShockwaveEffect(
                        nextTarget.getCenterX(), nextTarget.getCenterY(), 50, 400
                    ));
                    gameManager.effects.push(new gameManager.TextPopEffect(
                        nextTarget.getCenterX(), nextTarget.getCenterY() - 30,
                        '⚡ DESCARGA!', '#ccaaff', 800
                    ));
                }
 
                gameManager.effects.push(new gameManager.ChainLightningEffect(
                    { x: currentTarget.getCenterX(), y: currentTarget.getCenterY() },
                    { x: nextTarget.getCenterX(), y: nextTarget.getCenterY() },
                    200, 8, 18
                ));
 
                currentTarget = nextTarget;
            }
 
            // Stun no alvo primário
            if (Math.random() < this.stunChance) {
                enemy.applyStun(this.stunDuration);
                gameManager.effects.push(new gameManager.StunEffect(
                    enemy.getCenterX(), enemy.getCenterY(), this.stunDuration
                ));
            }
        }
 
        // ── GELO: Congelamento progressivo ───────────────────
        else if (this.arrowType === 'ice') {
            // Slow inicial
            if (typeof enemy.applySlow === 'function') {
                enemy.applySlow(this.slowFactor, 3000);
            }
 
            // Acumula stacks de gelo
            enemy._iceStacks = (enemy._iceStacks || 0) + 1;
 
            // Visual de cristal crescendo
            gameManager.effects.push(new gameManager.IceCrystalGrowEffect(
                enemy.getCenterX(), enemy.getCenterY(), enemy._iceStacks
            ));
 
            if (enemy._iceStacks >= 3) {
                // Congela totalmente
                enemy._iceStacks = 0;
                enemy.applyStun(this.freezeDuration);
                enemy._isFrozen = true;
                enemy._frozenDamageMult = this.critBonusOnFreeze;
 
                gameManager.effects.push(new gameManager.TextPopEffect(
                    enemy.getCenterX(), enemy.getCenterY() - 25,
                    '❄️ CONGELADO!', '#aaddff', 1200
                ));
 
                // Quando morrer congelado → efeito dominó
                const origTakeDamage = enemy.takeDamage.bind(enemy);
                enemy.takeDamage = (dmg, src) => {
                    const finalDmg = enemy._isFrozen ? dmg * (enemy._frozenDamageMult || 1) : dmg;
                    origTakeDamage(finalDmg, src);
                    if (enemy.hp <= 0 && enemy._isFrozen) {
                        enemy._isFrozen = false;
                        // Espalha gelo nos próximos
                        gameManager.enemies.forEach(nearby => {
                            if (nearby === enemy || nearby.hp <= 0) return;
                            const d = Math.hypot(enemy.getCenterX() - nearby.getCenterX(), enemy.getCenterY() - nearby.getCenterY());
                            if (d < 100) {
                                nearby._iceStacks = (nearby._iceStacks || 0) + 2;
                                if (typeof nearby.applySlow === 'function') nearby.applySlow(0.4, 2000);
                                gameManager.effects.push(new gameManager.IceCrystalGrowEffect(
                                    nearby.getCenterX(), nearby.getCenterY(), 2
                                ));
                            }
                        });
                    }
                };
            }
        }
 
        // ── VENENO: Névoa que se espalha ──────────────────────
        else if (this.arrowType === 'poison') {
            // DOT no alvo
            if (typeof enemy.applyPoison === 'function') {
                enemy.applyPoison(this.poisonDamagePerTick, this.poisonDuration, this.poisonTickRate);
            }
            enemy._isPoisoned = true;
 
            // Visual de veias brilhando verde
            gameManager.effects.push(new gameManager.AuraFireParticleEffect(
                enemy.getCenterX(), enemy.getCenterY(), 20, '#00ff44', 800
            ));
 
            // Contamina próximos
            gameManager.enemies.forEach(nearby => {
                if (nearby === enemy || nearby.hp <= 0) return;
                const d = Math.hypot(enemy.getCenterX() - nearby.getCenterX(), enemy.getCenterY() - nearby.getCenterY());
                if (d < this.spreadRadius && Math.random() < this.spreadChance) {
                    if (typeof nearby.applyPoison === 'function') {
                        // Veneno mais forte se vários infectados juntos
                        const infectedNearby = gameManager.enemies.filter(e =>
                            e._isPoisoned && Math.hypot(nearby.getCenterX() - e.getCenterX(), nearby.getCenterY() - e.getCenterY()) < 80
                        ).length;
                        const stackedDamage = this.poisonDamagePerTick * (1 + infectedNearby * 0.3);
                        nearby.applyPoison(stackedDamage, this.poisonDuration * 0.7, this.poisonTickRate);
                        nearby._isPoisoned = true;
                    }
                    gameManager.effects.push(new gameManager.AuraFireParticleEffect(
                        nearby.getCenterX(), nearby.getCenterY(), 12, '#00cc44', 500
                    ));
                }
            });
 
            // Morte envenenada → explode em gás tóxico
            const origHP = enemy.hp;
            const checkInterval = setInterval(() => {
                if (!enemy || !enemy._isPoisoned) { clearInterval(checkInterval); return; }
                if (enemy.hp <= 0) {
                    clearInterval(checkInterval);
                    enemy._isPoisoned = false;
                    // Explosão de gás
                    gameManager.enemies.forEach(e => {
                        if (e === enemy || e.hp <= 0) return;
                        const d = Math.hypot(enemy.getCenterX() - e.getCenterX(), enemy.getCenterY() - e.getCenterY());
                        if (d < 70) {
                            e.takeDamage(this.poisonDamagePerTick * 5, this.owner);
                            if (typeof e.applyPoison === 'function') {
                            e.applyPoison(this.poisonDamagePerTick, 2000, 400);
                            }
                        }
                    });
                    gameManager.effects.push(new gameManager.AuraFireParticleEffect(
                        enemy.getCenterX(), enemy.getCenterY(), 70, '#00ff44', 600
                    ));
                    gameManager.effects.push(new gameManager.TextPopEffect(
                        enemy.getCenterX(), enemy.getCenterY() - 30,
                        '☠️ GÁS TÓXICO!', '#00ff44', 1000
                    ));
                }
            }, 200);
            // Limpa se o inimigo sobreviver ao veneno
            setTimeout(() => {
                clearInterval(checkInterval);
                if (enemy) enemy._isPoisoned = false;
            }, this.poisonDuration + 500);
        }
    }
}

export class KateBishopArrow extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, owner, arrowType, gameManagerInstance) {
        super(x, y, targetX, targetY, speed, damage, owner, 'kateBishopArrow', 10, gameManagerInstance);
        this.arrowType = arrowType;
        this.spawnTime = Date.now();
        this.lifespan = 4000;

        // Define propriedades por tipo
        this.setupArrowType();
    }

    setupArrowType() {
        const colors = {
            sonic: '#9D00FF',
            magnetic: '#C0C0C0',
            pym: '#4169E1',
            gravity: '#8B008B',
            fragmentation: '#FF4500',
            nanocord: '#9370DB',
            photon: '#F0E68C'
        };

        this.color = colors[this.arrowType] || 'brown';

        switch (this.arrowType) {
            case 'sonic':
                this.stunRadius = 80;
                this.stunDuration = 2000;
                break;
            case 'magnetic':
                this.pullRadius = 100;
                this.disableDuration = 3000;
                break;
            case 'pym':
                this.sizeMultiplier = 1.5;
                this.sizeDuration = 5000;
                break;
            case 'gravity':
                this.gravityRadius = 120;
                this.gravityDuration = 4000;
                this.pullForce = 50;
                break;
            case 'fragmentation':
                this.fragments = 8;
                this.fragmentRadius = 60;
                break;
            case 'nanocord':
                this.cordRadius = 90;
                this.cordDuration = 4000;
                this.sharedDamage = true;
                break;
            case 'photon':
                this.blindRadius = 100;
                this.blindDuration = 3000;
                this.slowFactor = 0.5;
                break;
        }
    }

    update(deltaTime) {
        super.update(deltaTime);

        if (Date.now() - this.spawnTime > this.lifespan) {
            this.isDestroyed = true;
        }
    }

    draw(ctx, mjolnirImage, capShieldImage, usagentShieldImage, wandaIllusionImage) {
        const angle = Math.atan2(this.targetY - this.y, this.targetX - this.x);

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(angle);

        // Corpo da flecha
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.lineTo(15, 0);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Ponta
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(10, -5);
        ctx.moveTo(15, 0);
        ctx.lineTo(10, 5);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Efeitos especiais
        this.drawArrowEffect(ctx);

        ctx.restore();
    }

    drawArrowEffect(ctx) {
        const time = Date.now();

        switch (this.arrowType) {
            case 'sonic':
                // Ondas sonoras
                const wave1 = Math.sin(time / 100) * 5;
                const wave2 = Math.cos(time / 100) * 5;
                ctx.strokeStyle = 'rgba(157, 0, 255, 0.6)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, 10 + wave1, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(0, 0, 15 + wave2, 0, Math.PI * 2);
                ctx.stroke();
                break;

            case 'magnetic':
                // Campo magnético
                ctx.fillStyle = 'rgba(192, 192, 192, 0.5)';
                ctx.shadowColor = 'silver';
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.arc(0, 0, 8, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
                break;

            case 'pym':
                // Partículas quânticas
                for (let i = 0; i < 4; i++) {
                    const particleAngle = (Math.PI * 2 / 4) * i + time / 200;
                    const px = Math.cos(particleAngle) * 10;
                    const py = Math.sin(particleAngle) * 10;
                    ctx.fillStyle = `rgba(65, 105, 225, ${0.7 + Math.sin(time / 100 + i) * 0.3})`;
                    ctx.beginPath();
                    ctx.arc(px, py, 2, 0, Math.PI * 2);
                    ctx.fill();
                }
                break;

            case 'gravity':
                // Espiral gravitacional
                ctx.strokeStyle = 'rgba(139, 0, 139, 0.6)';
                ctx.lineWidth = 2;
                for (let r = 5; r < 15; r += 3) {
                    ctx.beginPath();
                    ctx.arc(0, 0, r, 0, Math.PI * 2);
                    ctx.stroke();
                }
                break;

            case 'fragmentation':
                // Micro cargas
                for (let i = 0; i < 6; i++) {
                    const angle = (Math.PI * 2 / 6) * i + time / 150;
                    const dist = 8 + Math.sin(time / 100 + i) * 2;
                    const px = Math.cos(angle) * dist;
                    const py = Math.sin(angle) * dist;
                    ctx.fillStyle = 'rgba(255, 69, 0, 0.8)';
                    ctx.beginPath();
                    ctx.arc(px, py, 2, 0, Math.PI * 2);
                    ctx.fill();
                }
                break;

            case 'nanocord':
                // Fios de energia
                ctx.strokeStyle = 'rgba(147, 112, 219, 0.7)';
                ctx.lineWidth = 1;
                for (let i = 0; i < 3; i++) {
                    const offset = (i - 1) * 5;
                    ctx.beginPath();
                    ctx.moveTo(-10, offset);
                    ctx.lineTo(-5, offset);
                    ctx.stroke();
                }
                break;

            case 'photon':
                // Brilho luminoso
                const glowSize = 12 + Math.sin(time / 80) * 4;
                ctx.fillStyle = `rgba(240, 230, 140, ${0.6 + Math.sin(time / 100) * 0.3})`;
                ctx.shadowColor = 'rgba(240, 230, 140, 0.8)';
                ctx.shadowBlur = 15;
                ctx.beginPath();
                ctx.arc(0, 0, glowSize, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
                break;
        }
    }

    onHit(enemy, gameManager) {
        const hitX = enemy.getCenterX();
        const hitY = enemy.getCenterY();

        switch (this.arrowType) {
            case 'sonic':
                // Onda sônica - atordoa área
                gameManager.enemies.forEach(e => {
                    const dist = Math.hypot(hitX - e.getCenterX(), hitY - e.getCenterY());
                    if (dist < this.stunRadius) {
                        e.applyStun(this.stunDuration);
                        e.isShootingInterrupted = true;
                        setTimeout(() => { e.isShootingInterrupted = false; }, this.stunDuration);
                    }
                });

                // Efeito visual
                gameManager.effects.push(new gameManager.USAgentShockwaveEffect(
                    hitX, hitY, this.stunRadius, 400
                ));
                break;

            case 'magnetic':
                // Atrai e desativa
                gameManager.enemies.forEach(e => {
                    const dist = Math.hypot(hitX - e.getCenterX(), hitY - e.getCenterY());
                    if (dist < this.pullRadius) {
                        const angle = Math.atan2(hitY - e.getCenterY(), hitX - e.getCenterX());
                        e.x += Math.cos(angle) * 30;
                        e.y += Math.sin(angle) * 30;
                        e.isDisarmed = true;
                        e.disarmEndTime = Date.now() + this.disableDuration;
                    }
                });

                gameManager.effects.push(new gameManager.AuraFireParticleEffect(
                    hitX, hitY, this.pullRadius, 'silver', 600
                ));
                break;

            case 'pym':
                // Aumenta tamanho do inimigo
                enemy.width *= this.sizeMultiplier;
                enemy.height *= this.sizeMultiplier;
                enemy.radius *= this.sizeMultiplier;
                enemy.maxHp *= 1.2;
                enemy.hp *= 1.2;

                setTimeout(() => {
                    enemy.width /= this.sizeMultiplier;
                    enemy.height /= this.sizeMultiplier;
                    enemy.radius /= this.sizeMultiplier;
                    enemy.maxHp /= 1.2;
                    enemy.hp = Math.min(enemy.hp, enemy.maxHp);
                }, this.sizeDuration);

                gameManager.effects.push(new gameManager.TextPopEffect(
                    hitX, hitY - 30, 'PYM!', 'blue', 1000
                ));
                break;

            case 'gravity':
                // ⭐ CAMPO GRAVITACIONAL MELHORADO
                const gravityField = {
                    x: hitX,
                    y: hitY,
                    radius: this.gravityRadius,
                    force: this.pullForce,
                    endTime: Date.now() + this.gravityDuration,
                    spawnTime: Date.now(),

                    // ⭐ NOVO: Sistema de órbita
                    trappedEnemies: [],
                    orbitSpeed: 0.5,
                    crushDamage: 5, // Dano por segundo no centro
                    crushRadius: 30,

                    // ⭐ Partículas gravitacionais
                    particles: []
                };

                // Marca inimigos presos
                gameManager.enemies.forEach(e => {
                    const dist = Math.hypot(hitX - e.getCenterX(), hitY - e.getCenterY());
                    if (dist < this.gravityRadius) {
                        gravityField.trappedEnemies.push({
                            enemy: e,
                            originalSpeed: e.vel,
                            orbitAngle: Math.atan2(e.getCenterY() - hitY, e.getCenterX() - hitX),
                            orbitDistance: dist
                        });
                        e.isInGravityField = true;
                    }
                });

                // Cria partículas
                for (let i = 0; i < 30; i++) {
                    gravityField.particles.push({
                        angle: Math.random() * Math.PI * 2,
                        distance: Math.random() * this.gravityRadius,
                        speed: 0.02 + Math.random() * 0.03,
                        size: 2 + Math.random() * 3,
                        alpha: Math.random()
                    });
                }

                gameManager.gravityFields = gameManager.gravityFields || [];
                gameManager.gravityFields.push(gravityField);

                // Efeito visual inicial
                gameManager.effects.push(new gameManager.USAgentShockwaveEffect(
                    hitX, hitY, this.gravityRadius, 800
                ));

                gameManager.effects.push(new gameManager.TextPopEffect(
                    hitX, hitY - 50, 'SINGULARIDADE!', 'purple', 1500
                ));
                break;

            case 'fragmentation':
                // Explosões em série
                for (let i = 0; i < this.fragments; i++) {
                    const angle = (Math.PI * 2 / this.fragments) * i;
                    const fragX = hitX + Math.cos(angle) * this.fragmentRadius;
                    const fragY = hitY + Math.sin(angle) * this.fragmentRadius;

                    setTimeout(() => {
                        gameManager.enemies.forEach(e => {
                            const dist = Math.hypot(fragX - e.getCenterX(), fragY - e.getCenterY());
                            if (dist < 40) {
                                e.takeDamage(this.damage * 0.5, this.owner);
                            }
                        });

                        gameManager.effects.push(new gameManager.RedHulkExplosionEffect(
                            fragX, fragY, 40, 200, 'orange'
                        ));
                    }, i * 150);
                }
                break;

            case 'nanocord':
                // ⭐ NANO-CORDAS MELHORADAS
                const trappedEnemies = gameManager.enemies.filter(e => {
                    const dist = Math.hypot(hitX - e.getCenterX(), hitY - e.getCenterY());
                    return dist < this.cordRadius && e.hp > 0;
                });

                if (trappedEnemies.length > 1) {
                    const cordGroup = {
                        enemies: trappedEnemies,
                        centerX: hitX,
                        centerY: hitY,
                        endTime: Date.now() + this.cordDuration,
                        spawnTime: Date.now(),
                        sharedDamage: true,

                        // ⭐ NOVO: Sistema de pulso elétrico
                        pulseInterval: 1000,
                        lastPulseTime: Date.now(),
                        pulseDamage: 10,

                        // ⭐ Animação de cordas
                        wavePhase: 0,

                        // ⭐ Contador de dano acumulado
                        totalDamageShared: 0
                    };

                    gameManager.cordGroups = gameManager.cordGroups || [];
                    gameManager.cordGroups.push(cordGroup);

                    trappedEnemies.forEach(e => {
                        e.isTrapped = true;
                        e.trapEndTime = Date.now() + this.cordDuration;
                        e.vel *= 0.3; // Reduz velocidade drasticamente

                        // Marca com efeito visual
                        gameManager.effects.push(new gameManager.BamfEffect(
                            e.getCenterX(),
                            e.getCenterY(),
                            'purple',
                            300
                        ));
                    });

                    gameManager.showUI(`Kate: ${trappedEnemies.length} inimigos conectados!`, 'special');
                }
                break;

            case 'photon':
                // Flash cegante
                gameManager.enemies.forEach(e => {
                    const dist = Math.hypot(hitX - e.getCenterX(), hitY - e.getCenterY());
                    if (dist < this.blindRadius) {
                        e.isBlinded = true;
                        e.blindEndTime = Date.now() + this.blindDuration;
                        e.accuracyReduction = 0.7; // 70% menos preciso
                        e.applySlow(this.slowFactor, this.blindDuration);
                    }
                });

                // Flash visual
                gameManager.effects.push(new gameManager.AuraFireParticleEffect(
                    hitX, hitY, this.blindRadius, 'white', 800
                ));

                gameManager.effects.push(new gameManager.RedHulkExplosionEffect(
                    hitX, hitY, this.blindRadius, 500, 'gold'
                ));
                break;
        }
    }
}

// 🆕 CLASSE DA FLECHA DE RESSONÂNCIA SÔNICA
export class SonicResonanceArrow {
    constructor(x, y, owner, gameManager) {
        this.id = `sonic-${Date.now()}`;
        this.x = x - 15;
        this.y = y - 15;
        this.width = 30;
        this.height = 30;
        this.spawnTime = Date.now();
        this.duration = 6000;
        this.radius = 150;
        this.owner = owner;
        this.gameManager = gameManager;
        this.connectedEnemies = [];
        this.pulseInterval = 500;
        this.lastPulseTime = 0;
        this.damageTransferRate = 0.30;
        
        // 🎨 Visual progressivo
        this.pulsePhase = 0; // 0 = lento, 1 = médio, 2 = rápido
        this.rotationAngle = 0;
        this.hologramRotation = 0;
        this.waveOffset = 0;
        
        // Partículas tecnológicas
        this.techParticles = [];
        for (let i = 0; i < 8; i++) {
            this.techParticles.push({
                angle: (Math.PI * 2 / 8) * i,
                distance: 20,
                speed: 0.02
            });
        }
    }
    
    getCenterX() { return this.x + this.width / 2; }
    getCenterY() { return this.y + this.height / 2; }
    
    update(deltaTime) {
        const now = Date.now();
        const elapsed = now - this.spawnTime;
        
        // Aumenta fase de pulso ao longo do tempo
        if (elapsed < 2000) this.pulsePhase = 0;
        else if (elapsed < 4000) this.pulsePhase = 1;
        else this.pulsePhase = 2;
        
        // Animações
        this.rotationAngle += 0.02;
        this.hologramRotation -= 0.03;
        this.waveOffset += 0.1;
        
        // Atualiza partículas
        this.techParticles.forEach(p => {
            p.angle += p.speed;
        });
        
        // Atualiza conexões
        if (now - this.lastPulseTime >= this.pulseInterval) {
            this.lastPulseTime = now;
            this.connectedEnemies = [];
            
            this.gameManager.enemies.forEach(enemy => {
                const dx = this.gameManager.getCenterX(enemy) - this.getCenterX();
                const dy = this.gameManager.getCenterY(enemy) - this.getCenterY();
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance <= this.radius && enemy.hp > 0) {
                    this.connectedEnemies.push(enemy);
                    
                    // Marca inimigo como conectado
                    if (!enemy.sonicResonanceMarker) {
                        enemy.sonicResonanceMarker = {
                            pulseScale: 1,
                            opacity: 1
                        };
                    }
                }
            });
        }
        
        return elapsed < this.duration;
    }
    
    checkCriticalHit(damage, target) {
        if (Math.random() < 0.15) {
            this.explode();
            return true;
        }
        return false;
    }
    
    explode() {
        const gm = this.gameManager;
        
        // 💥 BOOM SÔNICO CRÍTICO
        this.connectedEnemies.forEach(enemy => {
            if (enemy.hp > 0) {
                enemy.stunned = true;
                enemy.stunnedUntil = Date.now() + 2000;
                enemy.sonicDistortion = true; // Efeito de distorção
                
                // Efeito de onda de choque
                gm.effects.push(new gm.ShockwaveEffect(
                    gm.getCenterX(enemy),
                    gm.getCenterY(enemy),
                    80,
                    'rgba(0, 255, 255, 0.8)',
                    600
                ));
                
                // Partículas de explosão
                for (let i = 0; i < 12; i++) {
                    const angle = (Math.PI * 2 / 12) * i;
                    gm.effects.push(new gm.ParticleEffect(
                        gm.getCenterX(enemy),
                        gm.getCenterY(enemy),
                        Math.cos(angle) * 3,
                        Math.sin(angle) * 3,
                        'cyan',
                        800
                    ));
                }
            }
        });
        
        // Flash branco central
        gm.effects.push(new gm.FlashEffect(
            this.getCenterX(),
            this.getCenterY(),
            150,
            'white',
            300
        ));
        
        gm.showUI('⚡ RESSONÂNCIA CRÍTICA! Inimigos atordoados!', 'ultimate');
        this.duration = 0;
    }
    
    render(ctx) {
        const cx = this.getCenterX();
        const cy = this.getCenterY();
        const now = Date.now();
        
        // 🌊 Ondas de pulso concêntricas
        const pulseSpeed = [300, 200, 100][this.pulsePhase];
        const numWaves = 3;
        
        for (let i = 0; i < numWaves; i++) {
            const waveProgress = ((now + i * 200) % pulseSpeed) / pulseSpeed;
            const waveRadius = 15 + (waveProgress * 60);
            const waveOpacity = (1 - waveProgress) * 0.4;
            
            ctx.strokeStyle = `rgba(0, 255, 255, ${waveOpacity})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, waveRadius, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // ⚙️ Fragmentos holográficos triangulares girando
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.hologramRotation);
        
        for (let i = 0; i < 6; i++) {
            ctx.save();
            ctx.rotate((Math.PI * 2 / 6) * i);
            ctx.translate(25, 0);
            
            ctx.fillStyle = 'rgba(0, 200, 255, 0.3)';
            ctx.strokeStyle = 'cyan';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, -6);
            ctx.lineTo(4, 3);
            ctx.lineTo(-4, 3);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            
            ctx.restore();
        }
        ctx.restore();
        
        // 🔧 Corpo da flecha (carbono preto com circuitos)
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.rotationAngle);
        
        // Haste principal
        const gradient = ctx.createLinearGradient(-12, 0, 12, 0);
        gradient.addColorStop(0, '#1a1a1a');
        gradient.addColorStop(0.5, '#0a0a0a');
        gradient.addColorStop(1, '#1a1a1a');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(-12, -2, 24, 4);
        
        // Circuitos luminosos ao longo da haste
        ctx.strokeStyle = 'cyan';
        ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
            const x = -8 + i * 8;
            ctx.beginPath();
            ctx.moveTo(x, -2);
            ctx.lineTo(x + 3, -2);
            ctx.lineTo(x + 3, 2);
            ctx.lineTo(x + 6, 2);
            ctx.stroke();
        }
        
        ctx.restore();
        
        // 💠 Núcleo central pulsante
        const coreScale = 1 + Math.sin(now / 100) * 0.3;
        
        ctx.save();
        ctx.translate(cx, cy);
        
        // Brilho externo
        ctx.shadowBlur = 30;
        ctx.shadowColor = 'cyan';
        
        // Hexágono tecnológico
        ctx.fillStyle = 'rgba(0, 255, 255, 0.8)';
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i;
            const x = Math.cos(angle) * 10 * coreScale;
            const y = Math.sin(angle) * 10 * coreScale;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        
        // Núcleo interno branco
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(0, 0, 4 * coreScale, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
        
        // 🔷 Placas metálicas vibrando na ponta
        ctx.save();
        ctx.translate(cx, cy);
        
        for (let i = 0; i < 3; i++) {
            const plateAngle = (Math.PI * 2 / 3) * i + this.rotationAngle * 2;
            const vibration = Math.sin(now / 50 + i) * 2;
            
            ctx.save();
            ctx.rotate(plateAngle);
            ctx.translate(12 + vibration, 0);
            
            ctx.fillStyle = '#666';
            ctx.strokeStyle = 'cyan';
            ctx.lineWidth = 1;
            ctx.fillRect(-3, -5, 6, 10);
            ctx.strokeRect(-3, -5, 6, 10);
            
            ctx.restore();
        }
        ctx.restore();
        
        // 🎯 Indicador de raio (sutil)
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.15)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(cx, cy, this.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    
    renderConnections(ctx) {
        if (this.connectedEnemies.length === 0) return;
        
        const cx = this.getCenterX();
        const cy = this.getCenterY();
        const now = Date.now();
        
        ctx.save();
        
        // 🕸️ LINHAS DE RESSONÂNCIA (tremendo como frequência)
        this.connectedEnemies.forEach((enemy, index) => {
            const ex = this.gameManager.getCenterX(enemy);
            const ey = this.gameManager.getCenterY(enemy);
            
            // Linha principal da flecha ao inimigo
            ctx.strokeStyle = 'rgba(0, 255, 255, 0.6)';
            ctx.lineWidth = 2;
            ctx.shadowBlur = 15;
            ctx.shadowColor = 'cyan';
            
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            
            // Linha TREMENDO como onda sonora
            const segments = 20;
            for (let i = 1; i <= segments; i++) {
                const t = i / segments;
                const x = cx + (ex - cx) * t;
                const y = cy + (ey - cy) * t;
                
                // Adiciona vibração perpendicular
                const perpAngle = Math.atan2(ey - cy, ex - cx) + Math.PI / 2;
                const shake = Math.sin(t * 10 + this.waveOffset) * 3;
                const finalX = x + Math.cos(perpAngle) * shake;
                const finalY = y + Math.sin(perpAngle) * shake;
                
                ctx.lineTo(finalX, finalY);
            }
            ctx.stroke();
            
            // Pulsos viajando pela linha
            const pulsePos = (now % 800) / 800;
            const px = cx + (ex - cx) * pulsePos;
            const py = cy + (ey - cy) * pulsePos;
            
            ctx.fillStyle = 'white';
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.arc(px, py, 4, 0, Math.PI * 2);
            ctx.fill();
        });
        
        // Linhas entre inimigos próximos (rede)
        for (let i = 0; i < this.connectedEnemies.length; i++) {
            for (let j = i + 1; j < this.connectedEnemies.length; j++) {
                const e1 = this.connectedEnemies[i];
                const e2 = this.connectedEnemies[j];
                
                const ex1 = this.gameManager.getCenterX(e1);
                const ey1 = this.gameManager.getCenterY(e1);
                const ex2 = this.gameManager.getCenterX(e2);
                const ey2 = this.gameManager.getCenterY(e2);
                
                ctx.strokeStyle = 'rgba(0, 255, 255, 0.3)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(ex1, ey1);
                ctx.lineTo(ex2, ey2);
                ctx.stroke();
            }
        }
        
        ctx.restore();
        
        // 🎯 Símbolos nos inimigos conectados
        this.connectedEnemies.forEach(enemy => {
            if (enemy.sonicResonanceMarker) {
                const ex = this.gameManager.getCenterX(enemy);
                const ey = this.gameManager.getCenterY(enemy) - 30;
                
                const scale = 1 + Math.sin(now / 150) * 0.2;
                
                ctx.save();
                ctx.translate(ex, ey);
                ctx.scale(scale, scale);
                
                // Símbolo circular tecnológico
                ctx.strokeStyle = 'cyan';
                ctx.fillStyle = 'rgba(0, 255, 255, 0.2)';
                ctx.lineWidth = 2;
                ctx.shadowBlur = 10;
                ctx.shadowColor = 'cyan';
                
                ctx.beginPath();
                ctx.arc(0, 0, 8, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                
                // Linhas internas
                for (let i = 0; i < 4; i++) {
                    const angle = (Math.PI / 2) * i + now / 500;
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(Math.cos(angle) * 6, Math.sin(angle) * 6);
                    ctx.stroke();
                }
                
                ctx.restore();
            }
        });
    }
}

export class CapShieldProjectile extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, owner, bounces, gameManagerInstance) {
        super(x, y, targetX, targetY, speed, damage, owner, 'capShieldProjectile', 20, gameManagerInstance);

        this.bouncesLeft = bounces;
        this.isReturning = false;
        this.currentTarget = null;
        this.rotationSpeed = 0.3;

        // Dados de ricochete
        if (gameManagerInstance && gameManagerInstance.Champion && gameManagerInstance.Champion.championData) {
            const capData = gameManagerInstance.Champion.championData.captainamerica;
            this.ricochetChainRadius = capData.ricochetChainRadius || 180;
            this.ricochetDamageReduction = capData.ricochetDamageReduction || 0.1;
        } else {
            this.ricochetChainRadius = 180;
            this.ricochetDamageReduction = 0.1;
        }

        console.log('🛡️ Escudo criado com', bounces, 'ricochetes');
    }

    update(deltaTime) {
        // =====================
        // MODO RETORNO
        // =====================
        if (this.isReturning) {
            if (!this.owner || this.owner.isDestroyed) {
                console.log('❌ Escudo: Dono destruído');
                this.isDestroyed = true;
                if (this.owner && this.owner.isShieldActive !== undefined) {
                    this.owner.isShieldActive = false;
                }
                return;
            }

            const ownerX = this.owner.getCenterX();
            const ownerY = this.owner.getCenterY();
            const distToOwner = Math.hypot(ownerX - this.x, ownerY - this.y);

            // ⭐ CHEGOU NO DONO
            if (distToOwner < 35) {
                console.log('✅✅✅ ESCUDO RETORNOU! ✅✅✅');
                this.isDestroyed = true;
                this.owner.isShieldActive = false;
                console.log('🎯 Flag resetada para:', this.owner.isShieldActive);
                return;
            }

            // Move em direção ao dono
            const angle = Math.atan2(ownerY - this.y, ownerX - this.x);
            const moveAmount = this.speed * (deltaTime / 1000);
            this.x += Math.cos(angle) * moveAmount;
            this.y += Math.sin(angle) * moveAmount;
            this.rotation += this.rotationSpeed * (deltaTime / (1000 / 60));
            return;
        }

        // =====================
        // MODO ATAQUE - TELEGUIADO
        // =====================

        // Busca/atualiza alvo A CADA FRAME
        // ✅ FIX: inclui boss como alvo válido do escudo
        const capTargets = [...this.gameManager.enemies];
        if (this.gameManager.isBossFight && this.gameManager.currentBoss && !this.gameManager.currentBoss.isDead) {
            capTargets.push(this.gameManager.currentBoss);
        }

        if (!this.currentTarget || this.currentTarget.hp <= 0 ||
            !capTargets.includes(this.currentTarget)) {

            console.log('🎯 Buscando novo alvo, ricochetes restantes:', this.bouncesLeft);

            this.currentTarget = null;
            let closestDistance = Infinity;

            for (const enemy of capTargets) {
                if (!this.hitEnemies.includes(enemy.id) && enemy.hp > 0) {
                    const distToEnemy = Math.hypot(
                        this.x - enemy.getCenterX(),
                        this.y - enemy.getCenterY()
                    );
                    if (distToEnemy < this.ricochetChainRadius && distToEnemy < closestDistance) {
                        closestDistance = distToEnemy;
                        this.currentTarget = enemy;
                    }
                }
            }

            if (!this.currentTarget) {
                console.log('🔙 Sem alvos, RETORNANDO');
                this.isReturning = true;
                return;
            } else {
                console.log('🎯 Alvo:', this.currentTarget.type, 'a', closestDistance.toFixed(0), 'pixels');
            }
        }

        // ⭐ ATUALIZA POSIÇÃO DO ALVO A CADA FRAME (TELEGUIADO)
        if (this.currentTarget && this.currentTarget.hp > 0) {
            this.targetX = this.currentTarget.getCenterX();
            this.targetY = this.currentTarget.getCenterY();
        }

        // Calcula distância até o alvo
        const distanceToTarget = Math.hypot(this.targetX - this.x, this.targetY - this.y);

        console.log('📏 Distância até alvo:', distanceToTarget.toFixed(1));

        // ⭐ VERIFICAÇÃO DE IMPACTO - Aumentei para 30 pixels
        if (distanceToTarget <= 70) {
            console.log('💥💥💥 IMPACTO em', this.currentTarget.type, '💥💥💥');

            // Aplica dano
            if (!this.hitEnemies.includes(this.currentTarget.id)) {
                this.hitEnemies.push(this.currentTarget.id);
                this.currentTarget.takeDamage(this.damage, this.owner);
                this.damage *= (1 - this.ricochetDamageReduction);

                this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                    this.currentTarget.getCenterX(),
                    this.currentTarget.getCenterY() - 10,
                    `${this.damage.toFixed(0)}`,
                    'blue',
                    500
                ));

                console.log('✅ Dano aplicado:', this.damage.toFixed(0));
            }

            // Verifica ricochetes
            if (this.bouncesLeft > 0) {
                this.bouncesLeft--;
                console.log('⚡ Ricochete! Restam:', this.bouncesLeft);
                this.currentTarget = null; // Busca novo alvo
            } else {
                console.log('🔙 Ricochetes esgotados, RETORNANDO');
                this.isReturning = true;
            }
        } else {
            // Move em direção ao alvo
            const angle = Math.atan2(this.targetY - this.y, this.targetX - this.x);
            const moveAmount = this.speed * (deltaTime / 1000);
            this.x += Math.cos(angle) * moveAmount;
            this.y += Math.sin(angle) * moveAmount;
        }

        this.rotation += this.rotationSpeed * (deltaTime / (1000 / 60));
    }/*

## 🎯 MUDANÇAS PRINCIPAIS:

1. **⭐ TELEGUIADO**: Agora atualiza `targetX` e `targetY` **A CADA FRAME** com a posição atual do inimigo
2. **⭐ RAIO DE IMPACTO MAIOR**: Aumentei de 25 para 30 pixels para facilitar o acerto
3. **⭐ LOGS DETALHADOS**: Mostra a distância até o alvo a cada frame

---

## 📊 O QUE DEVE APARECER AGORA:
```
🛡️ Escudo criado com 3 ricochetes
🎯 Buscando novo alvo, ricochetes restantes: 3
🎯 Alvo: fast a 250 pixels
📏 Distância até alvo: 250.0
📏 Distância até alvo: 235.8
📏 Distância até alvo: 220.4
📏 Distância até alvo: 205.1
...
📏 Distância até alvo: 45.2
📏 Distância até alvo: 32.7
📏 Distância até alvo: 18.9  ← Aqui deve atingir!
💥💥💥 IMPACTO em fast 💥💥💥
✅ Dano aplicado: 25
⚡ Ricochete! Restam: 2
*/
}

export class LokiPoisonDagger extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, ownerId, gameManagerInstance, color = 'green') {
        super(x, y, targetX, targetY, speed, damage, ownerId, 'lokiPoisonDagger', 10, gameManagerInstance);
        this.color = color;
    }
}

// ============================================================
// 🔮 LOKI – Projétil do Cajado Esmeralda
// ============================================================
export class LokiStaffProjectile extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, owner, gameManagerInstance) {
        super(x, y, targetX, targetY, speed, damage, owner, 'lokiStaffProjectile', 10, gameManagerInstance);

        this.spawnTime = Date.now();
        this.lifespan = 4000;

        // Partículas de rastro mágico
        this.trail = [];
        this.trailTimer = 0;

        // Rotação dos veios internos
        this.innerRotation = 0;

        // Controla o "fio de fumaça" pós-disparo no cajado (gerenciado pelo Loki)
        this.staffSmokeDuration = 600; // ms
    }

    update(deltaTime) {
        // Expiração por tempo
        if (Date.now() - this.spawnTime > this.lifespan) {
            this.isDestroyed = true;
            return;
        }

        // Movimento padrão
        super.update(deltaTime);

        // Rotação dos veios internos
        this.innerRotation += (deltaTime / 1000) * 4;

        // Gera partículas de rastro de fumaça espiral
        this.trailTimer += deltaTime;
        if (this.trailTimer > 30) {
            this.trailTimer = 0;
            const angle = Math.atan2(this.targetY - this.y, this.targetX - this.x);
            const perpAngle = angle + Math.PI / 2;
            const spread = (Math.random() - 0.5) * 8;

            this.trail.push({
                x: this.x + Math.cos(perpAngle) * spread,
                y: this.y + Math.sin(perpAngle) * spread,
                life: 1.0,
                size: 4 + Math.random() * 3,
                decay: 0.04 + Math.random() * 0.03,
                spiralOffset: Math.random() * Math.PI * 2
            });
        }

        // Atualiza partículas de rastro
        for (let i = this.trail.length - 1; i >= 0; i--) {
            const p = this.trail[i];
            p.life -= p.decay;
            p.x += Math.sin(Date.now() / 200 + p.spiralOffset) * 0.3;
            if (p.life <= 0) this.trail.splice(i, 1);
        }
    }

    draw(ctx) {
        if (this.isDestroyed) return;

        ctx.save();

        // ─── RASTRO DE FUMAÇA ESPIRAL ────────────────────────────
        this.trail.forEach(p => {
            ctx.save();
            ctx.globalAlpha = p.life * 0.55;
            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * p.life);
            grad.addColorStop(0, `rgba(80, 255, 120, ${p.life * 0.7})`);
            grad.addColorStop(0.5, `rgba(0, 180, 60, ${p.life * 0.4})`);
            grad.addColorStop(1, `rgba(0, 80, 20, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        // ─── BRILHO EXTERNO (AURA VERDE) ─────────────────────────
        const glow = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 22);
        glow.addColorStop(0, 'rgba(0, 255, 80, 0.35)');
        glow.addColorStop(0.6, 'rgba(0, 180, 40, 0.15)');
        glow.addColorStop(1, 'rgba(0, 100, 20, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 22, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(this.x, this.y);

        // ─── ESFERA CRISTALINA PRINCIPAL ─────────────────────────
        const sphereGrad = ctx.createRadialGradient(-3, -3, 1, 0, 0, 10);
        sphereGrad.addColorStop(0, 'rgba(200, 255, 210, 0.95)');   // centro branco-esmeralda
        sphereGrad.addColorStop(0.3, 'rgba(60, 255, 100, 0.9)');   // verde brilhante
        sphereGrad.addColorStop(0.7, 'rgba(0, 180, 50, 0.85)');    // verde médio
        sphereGrad.addColorStop(1, 'rgba(0, 80, 20, 0.7)');        // borda escura

        ctx.shadowColor = '#00ff55';
        ctx.shadowBlur = 18;
        ctx.fillStyle = sphereGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // ─── VEIOS DE LUZ GIRANDO DENTRO DA ESFERA ───────────────
        const veioCount = 4;
        for (let v = 0; v < veioCount; v++) {
            const angle = this.innerRotation + (Math.PI * 2 / veioCount) * v;
            const x1 = Math.cos(angle) * 2;
            const y1 = Math.sin(angle) * 2;
            const x2 = Math.cos(angle) * 8;
            const y2 = Math.sin(angle) * 8;

            const veioGrad = ctx.createLinearGradient(x1, y1, x2, y2);
            veioGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
            veioGrad.addColorStop(1, 'rgba(100, 255, 140, 0)');

            ctx.strokeStyle = veioGrad;
            ctx.lineWidth = 1.2;
            ctx.globalAlpha = 0.75 + Math.sin(this.innerRotation * 2 + v) * 0.2;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // ─── BRILHO PULSANTE NO NÚCLEO ───────────────────────────
        const pulse = 0.6 + Math.sin(Date.now() / 80) * 0.3;
        ctx.fillStyle = `rgba(220, 255, 225, ${pulse})`;
        ctx.beginPath();
        ctx.arc(-2, -2, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        ctx.restore();
    }

    // Chamado ao atingir o inimigo — efeito de impacto
    onImpact(ctx, x, y) {
        if (!ctx) return;

        // Flash esmeralda
        ctx.save();
        ctx.globalAlpha = 0.85;
        const flash = ctx.createRadialGradient(x, y, 0, x, y, 30);
        flash.addColorStop(0, 'rgba(180, 255, 200, 0.95)');
        flash.addColorStop(0.4, 'rgba(0, 255, 80, 0.7)');
        flash.addColorStop(1, 'rgba(0, 100, 30, 0)');
        ctx.fillStyle = flash;
        ctx.beginPath();
        ctx.arc(x, y, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

export class DroneLaserProjectile extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, ownerId, color, width, lifespan, gameManagerInstance) {
        super(x, y, targetX, targetY, speed, damage, ownerId, 'droneLaserProjectile', 5, gameManagerInstance);
        this.color = color;
        this.width = width;
        this.lifespan = lifespan;
        this.spawnTime = Date.now();
    }

    update(deltaTime) {
        super.update(deltaTime);
        if (Date.now() - this.spawnTime > this.lifespan) {
            this.isDestroyed = true;
        }
    }
}

export class USAgentBullet extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, ownerId, gameManagerInstance) {
        super(x, y, targetX, targetY, speed, damage, ownerId, 'usagentBullet', 8, gameManagerInstance);
        this.angle    = Math.atan2(targetY - y, targetX - x);
        this.rotation = this.angle;
 
        // Rastro de distorção (falha na realidade)
        this.trail = [];
        this.trailMaxLen = 12;
 
        // Micro fragmentos digitais escuros
        this.glitchFragments = Array.from({ length: 4 }, () => ({
            offset: Math.random() * Math.PI * 2,
            dist:   4 + Math.random() * 5,
            size:   1 + Math.random(),
            blinkRate: 60 + Math.random() * 80,
        }));
    }
 
    update(deltaTime) {
        this.trail.push({ x: this.x, y: this.y, t: Date.now() });
        if (this.trail.length > this.trailMaxLen) this.trail.shift();
        // Rotação leve — projétil girou sutilmente
        this.rotation += 0.05 * (deltaTime / (1000 / 60));
        super.update(deltaTime);
    }
 
    draw(ctx) {
        const now = Date.now();
        ctx.save();
 
        // ── Distorção de calor no rastro (falha na realidade) ─
        for (let i = 1; i < this.trail.length; i++) {
            const pt    = this.trail[i];
            const prev  = this.trail[i - 1];
            const age   = (now - pt.t) / 140;
            const alpha = (1 - age) * (i / this.trail.length) * 0.45;
            if (alpha <= 0) continue;
 
            // Linha de distorção quase invisível — cinza-escuro
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = `rgba(20, 20, 40, 0.9)`;
            ctx.lineWidth   = (1 - age) * 4 * (i / this.trail.length);
            ctx.lineCap     = 'round';
            ctx.shadowColor = 'rgba(30, 60, 120, 0.5)';
            ctx.shadowBlur  = 4;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(pt.x, pt.y);
            ctx.stroke();
 
            // Contorno azul MUITO sutil no rastro
            if (i % 3 === 0) {
                ctx.globalAlpha = alpha * 0.4;
                ctx.strokeStyle = 'rgba(40, 80, 180, 0.8)';
                ctx.lineWidth   = 1;
                ctx.shadowBlur  = 6;
                ctx.beginPath();
                ctx.moveTo(prev.x, prev.y);
                ctx.lineTo(pt.x, pt.y);
                ctx.stroke();
            }
        }
 
        // ── Micro fragmentos digitais piscando ────────────────
        for (const fr of this.glitchFragments) {
            const blink = Math.sin(now / fr.blinkRate) > 0.2;
            if (!blink) continue;
 
            const a  = fr.offset + this.rotation * 0.3;
            const fx = this.x + Math.cos(a) * fr.dist;
            const fy = this.y + Math.sin(a) * fr.dist;
 
            ctx.globalAlpha = 0.55;
            ctx.fillStyle   = Math.sin(now / fr.blinkRate) > 0.6 ? '#1a1a2e' : '#1a3a6e';
            ctx.shadowColor = 'rgba(30,80,180,0.6)';
            ctx.shadowBlur  = 4;
            // Fragmento retangular (aspecto digital)
            ctx.fillRect(fx - fr.size / 2, fy - fr.size / 2, fr.size, fr.size * 0.6);
        }
 
        // ── Halo contorno azul frio SUTIL (tecnologia stealth) ─
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = 'rgba(50, 100, 220, 0.9)';
        ctx.lineWidth   = 1.2;
        ctx.shadowColor = 'rgba(50,100,255,0.4)';
        ctx.shadowBlur  = 8;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 8, 0, Math.PI * 2);
        ctx.stroke();
 
        // ── Núcleo preto fosco ────────────────────────────────
        ctx.globalAlpha = 1;
        const coreGrad  = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 6);
        coreGrad.addColorStop(0,   'rgba(30,  30,  50, 1)');
        coreGrad.addColorStop(0.5, 'rgba(10,  10,  30, 1)');
        coreGrad.addColorStop(1,   'rgba(0,    0,  15, 0.9)');
        ctx.fillStyle  = coreGrad;
        ctx.shadowColor = 'rgba(20,40,120,0.3)';
        ctx.shadowBlur  = 6;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 6, 0, Math.PI * 2);
        ctx.fill();
 
        ctx.restore();
    }
}

export class USAgentChargedShield extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, owner, bounces, gameManagerInstance) {
        // Inicializa como um projétil normal
        super(x, y, targetX, targetY, speed, damage, owner, 'usagentChargedShield', 20, gameManagerInstance);

        this.bouncesLeft = bounces;
        this.rotation = 0;
        this.spawnTime = Date.now();
        this.lifespan = 5000;
        this.hitEnemies = []; // Resetamos para a lógica de ricochete
    }

    // Método update que contém toda a lógica especial do escudo.
    update(deltaTime) {
        // Lógica de Movimento:
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const distance = Math.hypot(dx, dy);
        const moveAmount = this.speed * (deltaTime / 1000);

        if (distance > moveAmount) {
            const angle = Math.atan2(dy, dx);
            this.x += Math.cos(angle) * moveAmount;
            this.y += Math.sin(angle) * moveAmount;
        } else {
            // Se chegou perto do alvo, o escudo fica parado e espera o próximo ricochete
            this.x = this.targetX;
            this.y = this.targetY;
        }

        // Rotação visual (já estava no seu código)
        this.rotation += 0.3 * (deltaTime / 16.67);

        // Lógica de expiração (já estava no seu código)
        if (Date.now() - this.spawnTime > this.lifespan) {
            this.isDestroyed = true;
        }

        // NOTA: A lógica de Colisão/Ricochete *precisa* ficar em GameManager.updateProjectiles,
        // pois ela envolve interagir com a lista de inimigos (this.enemies).

        // Efeito de rastro de faíscas (você vai movê-lo para GameManager.updateProjectiles)
    }
}

export class WandaIllusionPulse extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, ownerId, gameManagerInstance) {
        super(x, y, targetX, targetY, speed, damage, ownerId, 'wandaIllusionPulse', 12, gameManagerInstance);
    }
}

export class DiamondShardProjectile extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, ownerId, gameManagerInstance, angle = null) {
        super(x, y, targetX, targetY, speed, damage, ownerId, 'diamondShardProjectile', 8, gameManagerInstance);

        // Se um ângulo foi fornecido, usa ele para movimento direcional
        if (angle !== null) {
            this.angle = angle;
            this.useDirectionalMovement = true;
        } else {
            this.useDirectionalMovement = false;
        }
    }

    // Em projectiles.js, SUBSTITUA o método draw() da classe DiamondShardProjectile:

    draw(ctx, mjolnirImage, capShieldImage, usagentShieldImage, wandaIllusionImage) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation || 0);

        const time = Date.now() / 1000;
        const pulse = Math.sin(time * 5) * 0.3 + 0.7;

        // ===============================
        // BRILHO EXTERNO
        // ===============================
        const glowGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radiusCollision * 2);
        glowGradient.addColorStop(0, `rgba(200, 230, 255, ${0.6 * pulse})`);
        glowGradient.addColorStop(0.5, `rgba(150, 200, 255, ${0.3 * pulse})`);
        glowGradient.addColorStop(1, 'rgba(100, 150, 255, 0)');

        ctx.fillStyle = glowGradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.radiusCollision * 2, 0, Math.PI * 2);
        ctx.fill();

        // ===============================
        // CRISTAL PRINCIPAL (Losango)
        // ===============================
        const size = this.radiusCollision * 1.5;

        // Preenchimento com gradiente
        const crystalGradient = ctx.createLinearGradient(-size, -size, size, size);
        crystalGradient.addColorStop(0, `rgba(220, 240, 255, ${0.9 * pulse})`);
        crystalGradient.addColorStop(0.5, `rgba(200, 230, 255, ${0.95 * pulse})`);
        crystalGradient.addColorStop(1, `rgba(180, 220, 255, ${0.85 * pulse})`);

        ctx.fillStyle = crystalGradient;
        ctx.strokeStyle = `rgba(255, 255, 255, ${pulse})`;
        ctx.lineWidth = 2;
        ctx.shadowColor = 'rgba(200, 230, 255, 0.8)';
        ctx.shadowBlur = 15;

        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.lineTo(size * 0.6, 0);
        ctx.lineTo(0, size);
        ctx.lineTo(-size * 0.6, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // ===============================
        // FACETAS INTERNAS (Brilho)
        // ===============================
        ctx.fillStyle = `rgba(255, 255, 255, ${0.7 * pulse})`;
        ctx.beginPath();
        ctx.moveTo(0, -size * 0.6);
        ctx.lineTo(size * 0.35, -size * 0.3);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(size * 0.35, size * 0.3);
        ctx.lineTo(0, size * 0.6);
        ctx.closePath();
        ctx.fill();

        ctx.shadowBlur = 0;

        // ===============================
        // PARTÍCULAS DE RASTRO
        // ===============================
        if (this.useDirectionalMovement && this.angle !== undefined) {
            for (let i = 1; i <= 3; i++) {
                const trailDist = i * 8;
                const trailX = -Math.cos(this.angle) * trailDist;
                const trailY = -Math.sin(this.angle) * trailDist;
                const trailAlpha = (0.4 - i * 0.1) * pulse;

                const trailGradient = ctx.createRadialGradient(trailX, trailY, 0, trailX, trailY, 4);
                trailGradient.addColorStop(0, `rgba(200, 230, 255, ${trailAlpha})`);
                trailGradient.addColorStop(1, 'rgba(150, 200, 255, 0)');

                ctx.fillStyle = trailGradient;
                ctx.beginPath();
                ctx.arc(trailX, trailY, 4 - i, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // ===============================
        // ESTRELAS DE BRILHO
        // ===============================
        ctx.strokeStyle = `rgba(255, 255, 255, ${pulse * 0.8})`;
        ctx.lineWidth = 1.5;

        for (let i = 0; i < 4; i++) {
            const starAngle = (Math.PI / 2) * i + time * 2;
            const starLength = 5 + Math.sin(time * 6 + i) * 2;

            ctx.beginPath();
            ctx.moveTo(Math.cos(starAngle) * 2, Math.sin(starAngle) * 2);
            ctx.lineTo(Math.cos(starAngle) * starLength, Math.sin(starAngle) * starLength);
            ctx.stroke();
        }

        ctx.restore();
    }

    update(deltaTime) {
        if (this.useDirectionalMovement) {
            const moveAmount = this.speed * (deltaTime / 1000);
            this.x += Math.cos(this.angle) * moveAmount;
            this.y += Math.sin(this.angle) * moveAmount;

            // Destrói se sair da tela
            if (this.gameManager && this.gameManager.canvas) {
                if (this.x < 0 || this.x > this.gameManager.canvas.width ||
                    this.y < 0 || this.y > this.gameManager.canvas.height) {
                    this.isDestroyed = true;
                }
            }
        } else {
            super.update(deltaTime);
        }
    }
}
export class SplitProjectile extends Projectile {
    constructor(x, y, targetEnemy, gameManagerInstance) {
        super(x, y, targetEnemy.getCenterX(), targetEnemy.getCenterY(), 8, 0, null, 'splitProjectile', 15, gameManagerInstance);
        this.target = targetEnemy;
        this.rotation = 0;
        this.reached = false;
    }

    update(deltaTime) {
        if (this.reached || !this.target || this.target.hp <= 0) {
            this.isDestroyed = true;
            return;
        }

        // Atualiza posição do alvo
        this.targetX = this.target.getCenterX();
        this.targetY = this.target.getCenterY();

        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const distance = Math.hypot(dx, dy);

        if (distance < this.speed) {
            this.reached = true;
            this.splitEnemy();
            return;
        }

        const angle = Math.atan2(dy, dx);
        this.x += Math.cos(angle) * this.speed;
        this.y += Math.sin(angle) * this.speed;
        this.rotation += 0.2;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        // Símbolo de divisão
        ctx.strokeStyle = '#8B4513';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.lineTo(15, 0);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(-5, -8, 4, 0, Math.PI * 2);
        ctx.arc(5, 8, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#8B4513';
        ctx.fill();

        ctx.restore();

        // Rastro
        ctx.fillStyle = 'rgba(139, 69, 19, 0.3)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 15, 0, Math.PI * 2);
        ctx.fill();
    }

    splitEnemy() {
        const enemy = this.target;
        const splitCount = 5;
        const newHealth = enemy.hp / splitCount;
        const newDamage = (enemy.data.baseDamage || 10) / splitCount;
        const originalX = enemy.x;
        const originalY = enemy.y;

        // Remove original
        const index = this.gameManager.enemies.indexOf(enemy);
        if (index > -1) {
            this.gameManager.enemies.splice(index, 1);
        }

        // Cria 5 cópias menores
        for (let i = 0; i < splitCount; i++) {
            const angle = (Math.PI * 2 / splitCount) * i;
            const spreadDistance = 40;

            const newEnemy = new this.gameManager.Enemy(
                `split-${Date.now()}-${i}`,
                originalX + Math.cos(angle) * spreadDistance,
                originalY + Math.sin(angle) * spreadDistance,
                enemy.type,
                {
                    ...enemy.data,
                    hp: newHealth,
                    baseDamage: newDamage,
                    radius: enemy.data.radius * 0.6
                },
                enemy.path
            );

            newEnemy.gameManager = this.gameManager;
            newEnemy.hp = newHealth;
            newEnemy.maxHp = newHealth;
            newEnemy.pathIndex = enemy.pathIndex;
            newEnemy.isSplit = true;

            this.gameManager.enemies.push(newEnemy);
        }

        // Efeito visual
        for (let i = 0; i < 20; i++) {
            const angle = (Math.PI * 2 / 20) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                originalX + Math.cos(angle) * 30,
                originalY + Math.sin(angle) * 30,
                20,
                'brown',
                400
            ));
        }
    }
}
// ===============================
// 🌈 KAROLINA PRISM BEAM - LASER ARCO-ÍRIS PERSEGUIDOR (MELHORADO)
// ===============================
export class KarolinaPrismBeam extends Projectile {
    constructor(x, y, targetEnemy, damage, owner, gameManager) {
        super(x, y, 0, 0, 0, damage, owner);
        this.target = targetEnemy;
        this.speed = 400;
        this.radiusCollision = 15;
        this.type = 'karolinaPrismBeam';
        this.gameManager = gameManager;
        this.isPiercing = false;
        this.rotation = 0;
        this.trailParticles = [];
        this.hue = 0; // Para rotação de cor arco-íris
        this.spawnTime = Date.now();
        this.maxLifetime = 8000; // 8 segundos máximo

        // ✨ NOVO: Partículas extras
        this.spiralParticles = [];
        this.glowPulse = 0;
    }

    update(deltaTime) {
        // Verifica lifetime
        if (Date.now() - this.spawnTime > this.maxLifetime) {
            this.explode();
            this.isDestroyed = true;
            return;
        }

        // Verifica se alvo ainda existe
        if (!this.target || this.target.hp <= 0) {
            this.explode();
            this.isDestroyed = true;
            return;
        }

        // Persegue o alvo (teleguiado)
        this.targetX = this.target.getCenterX();
        this.targetY = this.target.getCenterY();

        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const distance = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);

        // Movimento
        const moveAmount = this.speed * (deltaTime / 1000);
        this.x += Math.cos(angle) * moveAmount;
        this.y += Math.sin(angle) * moveAmount;
        this.rotation += 0.3;
        this.hue = (this.hue + 3) % 360;
        this.glowPulse += 0.1;

        // Adiciona partículas de rastro INTENSAS
        for (let i = 0; i < 3; i++) {
            this.trailParticles.push({
                x: this.x + (Math.random() - 0.5) * 10,
                y: this.y + (Math.random() - 0.5) * 10,
                hue: (this.hue + Math.random() * 60) % 360,
                life: 1,
                size: 8 + Math.random() * 6
            });
        }

        if (this.trailParticles.length > 40) {
            this.trailParticles.shift();
        }

        // Partículas espirais
        const spiralAngle = this.rotation * 2;
        for (let s = 0; s < 2; s++) {
            const sa = spiralAngle + s * Math.PI;
            this.spiralParticles.push({
                x: this.x + Math.cos(sa) * 20,
                y: this.y + Math.sin(sa) * 20,
                hue: (this.hue + s * 180) % 360,
                life: 1,
                size: 5
            });
        }

        if (this.spiralParticles.length > 30) {
            this.spiralParticles.shift();
        }

        // Atualiza partículas
        this.trailParticles.forEach(p => {
            p.life -= 0.03;
            p.size -= 0.2;
        });

        this.spiralParticles.forEach(p => {
            p.life -= 0.05;
        });

        // Colisão
        if (distance < this.radiusCollision + this.target.radius) {
            this.target.takeDamage(this.damage, this.owner);
            this.explode();
            this.isDestroyed = true;
        }
    }

    explode() {
        const data = this.gameManager.Champion.championData.karolinadean;

        // Explosão em área
        this.gameManager.enemies.forEach(enemy => {
            const dist = Math.hypot(this.x - enemy.getCenterX(), this.y - enemy.getCenterY());
            if (dist < data.beamExplosionRadius) {
                enemy.takeDamage(this.damage * 0.5, this.owner);
            }
        });

        // Efeito visual épico
        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.x, this.y,
            data.beamExplosionRadius,
            600,
            `hsl(${this.hue}, 100%, 60%)`
        ));

        // Múltiplas ondas de cores
        for (let w = 0; w < 3; w++) {
            setTimeout(() => {
                const waveHue = (this.hue + w * 120) % 360;
                this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                    this.x, this.y,
                    data.beamExplosionRadius * (0.6 + w * 0.2),
                    300
                ));
            }, w * 100);
        }

        // Partículas coloridas em espiral
        for (let i = 0; i < 40; i++) {
            const angle = (Math.PI * 2 / 40) * i;
            const particleHue = (this.hue + i * 9) % 360;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.x + Math.cos(angle) * 25,
                this.y + Math.sin(angle) * 25,
                14,
                `hsl(${particleHue}, 100%, 60%)`,
                1000
            ));
        }
    }

    draw(ctx) {
        ctx.save();

        // ===============================
        // RASTRO ARCO-ÍRIS INTENSO
        // ===============================
        this.trailParticles.forEach((p, index) => {
            if (p.life > 0 && p.size > 0) {
                const particleGradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
                particleGradient.addColorStop(0, `hsla(${p.hue}, 100%, 80%, ${p.life})`);
                particleGradient.addColorStop(0.5, `hsla(${p.hue}, 100%, 60%, ${p.life * 0.7})`);
                particleGradient.addColorStop(1, `hsla(${p.hue}, 100%, 40%, 0)`);

                ctx.fillStyle = particleGradient;
                ctx.shadowColor = `hsl(${p.hue}, 100%, 60%)`;
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
            }
        });

        // Partículas espirais
        this.spiralParticles.forEach(p => {
            if (p.life > 0) {
                const spiralGradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
                spiralGradient.addColorStop(0, `hsla(${p.hue}, 100%, 90%, ${p.life})`);
                spiralGradient.addColorStop(1, `hsla(${p.hue}, 100%, 50%, 0)`);

                ctx.fillStyle = spiralGradient;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        // ===============================
        // NÚCLEO DO BEAM - MULTICAMADAS
        // ===============================
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        const pulse = Math.sin(this.glowPulse) * 0.3 + 0.7;

        // Camada 1: Brilho externo massivo
        const outerGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, 50);
        outerGlow.addColorStop(0, `hsla(${this.hue}, 100%, 80%, ${0.6 * pulse})`);
        outerGlow.addColorStop(0.5, `hsla(${(this.hue + 60) % 360}, 100%, 70%, ${0.4 * pulse})`);
        outerGlow.addColorStop(1, `hsla(${(this.hue + 120) % 360}, 100%, 60%, 0)`);

        ctx.fillStyle = outerGlow;
        ctx.beginPath();
        ctx.arc(0, 0, 50, 0, Math.PI * 2);
        ctx.fill();

        // Camada 2: Anel arco-íris
        for (let r = 0; r < 3; r++) {
            const ringRadius = 30 - r * 8;
            const ringHue = (this.hue + r * 120) % 360;
            const ringAlpha = (0.7 - r * 0.2) * pulse;

            ctx.strokeStyle = `hsla(${ringHue}, 100%, 70%, ${ringAlpha})`;
            ctx.lineWidth = 3;
            ctx.shadowColor = `hsl(${ringHue}, 100%, 60%)`;
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.shadowBlur = 0;

        // Camada 3: Estrela central giratória MAIOR
        ctx.strokeStyle = `hsl(${this.hue}, 100%, 95%)`;
        ctx.fillStyle = `hsl(${this.hue}, 100%, 80%)`;
        ctx.lineWidth = 4;
        ctx.shadowColor = `hsl(${this.hue}, 100%, 70%)`;
        ctx.shadowBlur = 25;

        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
            const angle = (Math.PI * 2 / 12) * i;
            const outerRadius = 22;
            const innerRadius = 10;

            if (i === 0) {
                ctx.moveTo(Math.cos(angle) * outerRadius, Math.sin(angle) * outerRadius);
            } else {
                ctx.lineTo(Math.cos(angle) * outerRadius, Math.sin(angle) * outerRadius);
            }

            const midAngle = angle + Math.PI / 12;
            ctx.lineTo(Math.cos(midAngle) * innerRadius, Math.sin(midAngle) * innerRadius);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;

        // Camada 4: Anéis orbitais coloridos
        for (let r = 0; r < 5; r++) {
            const ringHue = (this.hue + r * 72) % 360;
            const ringAngle = this.rotation * (r % 2 === 0 ? 1.5 : -1.5);
            const ringRadius = 25 + r * 6;
            const ringAlpha = (0.8 - r * 0.12) * pulse;

            ctx.save();
            ctx.rotate(ringAngle);
            ctx.strokeStyle = `hsla(${ringHue}, 100%, 75%, ${ringAlpha})`;
            ctx.lineWidth = 2;
            ctx.setLineDash([8, 4]);
            ctx.shadowColor = `hsl(${ringHue}, 100%, 60%)`;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.shadowBlur = 0;
            ctx.restore();
        }

        // Camada 5: Núcleo branco brilhante
        const coreGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 8);
        coreGradient.addColorStop(0, `rgba(255, 255, 255, ${pulse})`);
        coreGradient.addColorStop(0.5, `hsla(${this.hue}, 100%, 90%, ${pulse * 0.9})`);
        coreGradient.addColorStop(1, `hsla(${this.hue}, 100%, 70%, ${pulse * 0.7})`);

        ctx.fillStyle = coreGradient;
        ctx.shadowColor = 'rgba(255, 255, 255, 1)';
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.restore();
    }
}

// ===============================
// ☀️💥 SUPERNOVA BEAM - LASER GIGANTE DIRECIONADO
// ===============================
export class SupernovaBeam {
    constructor(x, y, angle, damage, length, width, duration, owner, gameManager) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.damage = damage;
        this.length = length;
        this.width = width;
        this.duration = duration;
        this.owner = owner;
        this.gameManager = gameManager;
        this.spawnTime = Date.now();
        this.hitEnemies = new Set();
        this.solarFlames = [];
        this.hue = 30; // Começa em amarelo/laranja

        // Cria chamas solares ao longo do beam
        this.createSolarFlames();

        // Som/Efeito de disparo
        this.createLaunchEffect();
    }

    createLaunchEffect() {
        // Explosão na origem
        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.x, this.y, 80, 800, 'rgba(255, 200, 0, 1)'
        ));

        // Partículas de energia
        for (let i = 0; i < 30; i++) {
            const particleAngle = this.angle + (Math.random() - 0.5) * 0.5;
            const distance = Math.random() * 50;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.x + Math.cos(particleAngle) * distance,
                this.y + Math.sin(particleAngle) * distance,
                15,
                ['yellow', 'orange', 'white'][Math.floor(Math.random() * 3)],
                1000
            ));
        }
    }

    createSolarFlames() {
        const numFlames = Math.floor(this.length / 30);
        for (let i = 0; i < numFlames; i++) {
            const dist = (i / numFlames) * this.length;
            const flameX = this.x + Math.cos(this.angle) * dist;
            const flameY = this.y + Math.sin(this.angle) * dist;

            this.solarFlames.push({
                x: flameX,
                y: flameY,
                radius: 40,
                duration: 3000,
                spawnTime: Date.now() + i * 50,
                damage: this.damage * 0.3,
                owner: this.owner
            });
        }
    }

    update(deltaTime) {
        const elapsed = Date.now() - this.spawnTime;

        // Verifica se expirou
        if (elapsed > this.duration) {
            return false; // Será removido
        }

        // Atualiza cor (rotação de matiz)
        this.hue = (30 + (elapsed / this.duration) * 30) % 60; // Varia entre amarelo e laranja

        // Verifica colisão com inimigos
        this.gameManager.enemies.forEach(enemy => {
            if (this.hitEnemies.has(enemy.id)) return;

            // Calcula distância do inimigo ao raio
            const ex = enemy.getCenterX();
            const ey = enemy.getCenterY();

            const dx = ex - this.x;
            const dy = ey - this.y;
            const dot = dx * Math.cos(this.angle) + dy * Math.sin(this.angle);

            if (dot < 0 || dot > this.length) return;

            const closestX = this.x + Math.cos(this.angle) * dot;
            const closestY = this.y + Math.sin(this.angle) * dot;

            const dist = Math.hypot(ex - closestX, ey - closestY);

            if (dist < this.width / 2 + enemy.radius) {
                this.hitEnemies.add(enemy.id);
                enemy.takeDamage(this.damage, this.owner);

                // Efeito de impacto
                this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                    ex, ey, 50, 400, 'rgba(255, 150, 0, 0.8)'
                ));

                // Partículas
                for (let i = 0; i < 8; i++) {
                    const angle = (Math.PI * 2 / 8) * i;
                    this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                        ex + Math.cos(angle) * 15,
                        ey + Math.sin(angle) * 15,
                        10,
                        ['yellow', 'orange', 'red'][Math.floor(Math.random() * 3)],
                        500
                    ));
                }

                // Chance de cegar
                if (Math.random() < 0.5) {
                    enemy.isBlinded = true;
                    enemy.blindEndTime = Date.now() + 3000;
                    enemy.damageMultiplier = (enemy.damageMultiplier || 1) * 0.5;
                }
            }
        });

        return true; // Continua ativo
    }

    draw(ctx) {
        const elapsed = Date.now() - this.spawnTime;
        const progress = elapsed / this.duration;
        const alpha = 1 - progress;

        if (alpha <= 0) return;

        ctx.save();

        // ===============================
        // NÚCLEO DO LASER
        // ===============================
        const endX = this.x + Math.cos(this.angle) * this.length;
        const endY = this.y + Math.sin(this.angle) * this.length;

        // Brilho externo pulsante
        const pulse = Math.sin(elapsed / 50) * 10;
        const outerGradient = ctx.createLinearGradient(
            this.x, this.y,
            this.x + Math.cos(this.angle) * 100,
            this.y + Math.sin(this.angle) * 100
        );
        outerGradient.addColorStop(0, `hsla(${this.hue}, 100%, 80%, ${alpha * 0.4})`);
        outerGradient.addColorStop(0.5, `hsla(${this.hue}, 100%, 60%, ${alpha * 0.3})`);
        outerGradient.addColorStop(1, `hsla(${this.hue}, 100%, 40%, 0)`);

        ctx.strokeStyle = outerGradient;
        ctx.lineWidth = this.width + pulse * 2;
        ctx.lineCap = 'round';
        ctx.shadowColor = `hsl(${this.hue}, 100%, 60%)`;
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        // Laser principal
        const mainGradient = ctx.createLinearGradient(
            this.x, this.y,
            this.x + Math.cos(this.angle) * 100,
            this.y + Math.sin(this.angle) * 100
        );
        mainGradient.addColorStop(0, `hsla(${this.hue + 10}, 100%, 90%, ${alpha})`);
        mainGradient.addColorStop(0.5, `hsla(${this.hue}, 100%, 70%, ${alpha * 0.9})`);
        mainGradient.addColorStop(1, `hsla(${this.hue - 10}, 100%, 50%, ${alpha * 0.6})`);

        ctx.strokeStyle = mainGradient;
        ctx.lineWidth = this.width * 0.7;
        ctx.shadowBlur = 40;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        // Núcleo branco brilhante
        const coreGradient = ctx.createLinearGradient(
            this.x, this.y,
            this.x + Math.cos(this.angle) * 100,
            this.y + Math.sin(this.angle) * 100
        );
        coreGradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        coreGradient.addColorStop(0.5, `rgba(255, 255, 200, ${alpha * 0.8})`);
        coreGradient.addColorStop(1, `rgba(255, 200, 100, ${alpha * 0.6})`);

        ctx.strokeStyle = coreGradient;
        ctx.lineWidth = this.width * 0.3;
        ctx.shadowBlur = 50;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();

        ctx.shadowBlur = 0;

        // ===============================
        // ONDAS DE CHOQUE AO LONGO DO BEAM
        // ===============================
        const numWaves = 8;
        for (let i = 0; i < numWaves; i++) {
            const waveProgress = ((elapsed / 100 + i * 0.2) % 1);
            const waveDist = this.length * waveProgress;
            const waveX = this.x + Math.cos(this.angle) * waveDist;
            const waveY = this.y + Math.sin(this.angle) * waveDist;

            const waveGradient = ctx.createRadialGradient(waveX, waveY, 0, waveX, waveY, this.width);
            waveGradient.addColorStop(0, `hsla(${this.hue}, 100%, 90%, ${alpha * (1 - waveProgress)})`);
            waveGradient.addColorStop(1, `hsla(${this.hue}, 100%, 50%, 0)`);

            ctx.fillStyle = waveGradient;
            ctx.beginPath();
            ctx.arc(waveX, waveY, this.width * (0.5 + waveProgress * 0.5), 0, Math.PI * 2);
            ctx.fill();
        }

        // ===============================
        // PARTÍCULAS SOLARES ORBITANDO
        // ===============================
        const numParticles = 20;
        for (let i = 0; i < numParticles; i++) {
            const particleProgress = (i / numParticles + elapsed / 500) % 1;
            const particleDist = this.length * particleProgress;
            const particleX = this.x + Math.cos(this.angle) * particleDist;
            const particleY = this.y + Math.sin(this.angle) * particleDist;

            // Órbita ao redor do beam
            const orbitAngle = elapsed / 100 + i * 0.5;
            const orbitRadius = this.width * 0.4;
            const px = particleX + Math.cos(orbitAngle) * orbitRadius;
            const py = particleY + Math.sin(orbitAngle) * orbitRadius;

            const particleGradient = ctx.createRadialGradient(px, py, 0, px, py, 8);
            particleGradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
            particleGradient.addColorStop(1, `hsla(${this.hue}, 100%, 60%, 0)`);

            ctx.fillStyle = particleGradient;
            ctx.beginPath();
            ctx.arc(px, py, 8, 0, Math.PI * 2);
            ctx.fill();
        }

        // ===============================
        // EXPLOSÃO NA PONTA
        // ===============================
        const tipGradient = ctx.createRadialGradient(endX, endY, 0, endX, endY, this.width * 1.5);
        tipGradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        tipGradient.addColorStop(0.3, `hsla(${this.hue + 10}, 100%, 80%, ${alpha * 0.8})`);
        tipGradient.addColorStop(0.7, `hsla(${this.hue}, 100%, 60%, ${alpha * 0.5})`);
        tipGradient.addColorStop(1, `hsla(${this.hue - 10}, 100%, 40%, 0)`);

        ctx.fillStyle = tipGradient;
        ctx.shadowColor = `hsl(${this.hue}, 100%, 60%)`;
        ctx.shadowBlur = 40;
        ctx.beginPath();
        ctx.arc(endX, endY, this.width * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.restore();
    }
}

// ==============================================
// 🃏 CARTA CINÉTICA DO GAMBIT
// ==============================================
export class GambitCard extends Projectile {
    constructor(x, y, vx, vy, damage, heal, owner, gameManager) {
        super(x, y, 0, 0, 600, damage, owner);

        this.vx = vx;
        this.vy = vy;
        this.heal = heal;
        this.gameManager = gameManager;
        this.rotation = 0;
        this.hitEnemies = [];
        this.hitAllies = [];
        this.type = 'gambitCard';
        this.radiusCollision = 15;
        this.trailParticles = [];
        this.isPiercing = false;
    }

    update(deltaTime) {
        this.x += this.vx * (deltaTime / 1000);
        this.y += this.vy * (deltaTime / 1000);
        this.rotation += 0.3;

        // Rastro de partículas
        this.trailParticles.push({
            x: this.x,
            y: this.y,
            life: 1
        });

        if (this.trailParticles.length > 8) {
            this.trailParticles.shift();
        }

        this.trailParticles.forEach(p => p.life -= 0.1);

        // Sai da tela
        const canvas = this.gameManager.canvas;
        if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
            this.isDestroyed = true;
        }

        // Colisão com inimigos (DANO)
        this.gameManager.enemies.forEach(enemy => {
            if (this.hitEnemies.includes(enemy.id)) return;

            const dist = Math.hypot(this.x - enemy.getCenterX(), this.y - enemy.getCenterY());
            if (dist < this.radiusCollision + enemy.radius) {
                enemy.takeDamage(this.damage, this.owner);
                this.hitEnemies.push(enemy.id);

                this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                    this.x, this.y, 30, 300, 'magenta'
                ));

                this.isDestroyed = true;
            }
        });

        // Colisão com aliados (CURA)
        this.gameManager.champions.forEach(ally => {
            if (this.hitAllies.includes(ally.id) || ally.hp >= ally.maxHp) return;

            const dist = Math.hypot(this.x - ally.getCenterX(), this.y - ally.getCenterY());
            if (dist < this.radiusCollision + 25) {
                ally.hp = Math.min(ally.maxHp, ally.hp + this.heal);
                this.hitAllies.push(ally.id);

                this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                    ally.getCenterX(),
                    ally.getCenterY() - 20,
                    `+${this.heal}`,
                    'lime',
                    600
                ));

                this.isDestroyed = true;
            }
        });
    }

    draw(ctx) {
        // ✨ Rastro de partículas mais intenso
        this.trailParticles.forEach(p => {
            if (p.life > 0) {
                const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 10);
                gradient.addColorStop(0, `rgba(255, 0, 255, ${p.life * 0.8})`);
                gradient.addColorStop(0.5, `rgba(200, 0, 200, ${p.life * 0.5})`);
                gradient.addColorStop(1, 'rgba(150, 0, 150, 0)');

                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
                ctx.fill();

                // ✨ Partículas adicionais menores
                ctx.fillStyle = `rgba(255, 100, 255, ${p.life * 0.6})`;
                ctx.beginPath();
                ctx.arc(p.x + Math.random() * 4 - 2, p.y + Math.random() * 4 - 2, 3, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        // 🎴 Carta (retângulo com gradiente roxo/magenta)
        const gradient = ctx.createLinearGradient(-10, -14, 10, 14);
        gradient.addColorStop(0, 'rgba(255, 0, 255, 1)');
        gradient.addColorStop(0.3, 'rgba(220, 0, 220, 1)');
        gradient.addColorStop(0.7, 'rgba(200, 0, 200, 1)');
        gradient.addColorStop(1, 'rgba(150, 0, 150, 1)');

        ctx.fillStyle = gradient;
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;

        // ✨ Brilho externo pulsante
        const pulseIntensity = 15 + Math.sin(Date.now() / 100) * 5;
        ctx.shadowColor = 'magenta';
        ctx.shadowBlur = pulseIntensity;

        ctx.beginPath();
        ctx.roundRect(-10, -14, 20, 28, 3);
        ctx.fill();
        ctx.stroke();

        // 💎 Símbolo de diamante
        ctx.fillStyle = 'white';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowBlur = 8;
        ctx.shadowColor = 'white';
        ctx.fillText('♦', 0, 0);

        // ✨ Aura interna
        const innerGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, 8);
        innerGlow.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
        innerGlow.addColorStop(1, 'rgba(255, 0, 255, 0)');
        ctx.fillStyle = innerGlow;
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

// ==============================================
// 💚 CARTA DE CURA RICOCHETEANTE (Boost Bridge)
// ==============================================
export class GambitHealingCard extends Projectile {
    constructor(x, y, target, heal, bounces, healBonus, buffDuration, owner, gameManager) {
        super(x, y, 0, 0, 800, 0, owner);

        this.target = target;
        this.heal = heal;
        this.bouncesLeft = bounces;
        this.healBonus = healBonus;
        this.buffDuration = buffDuration;
        this.gameManager = gameManager;
        this.hitAllies = [];
        this.type = 'healingCard';
        this.radiusCollision = 20;
        this.trailParticles = [];
        this.rotation = 0;
    }

    update(deltaTime) {
        if (!this.target || this.target.hp <= 0) {
            this.findNextTarget();
            if (!this.target) {
                this.isDestroyed = true;
                return;
            }
        }

        // Move em direção ao alvo
        const angle = Math.atan2(this.target.getCenterY() - this.y, this.target.getCenterX() - this.x);
        this.x += Math.cos(angle) * this.vel * (deltaTime / 1000);
        this.y += Math.sin(angle) * this.vel * (deltaTime / 1000);
        this.rotation += 0.25;

        // Rastro
        this.trailParticles.push({ x: this.x, y: this.y, life: 1 });
        if (this.trailParticles.length > 12) this.trailParticles.shift();
        this.trailParticles.forEach(p => p.life -= 0.06);

        // Colisão com alvo
        const dist = Math.hypot(this.x - this.target.getCenterX(), this.y - this.target.getCenterY());
        if (dist < this.radiusCollision + 25) {
            // Cura
            this.target.hp = Math.min(this.target.maxHp, this.target.hp + this.heal);
            this.hitAllies.push(this.target.id);

            // Aplica buff de cura aumentada
            this.target.healBoostBuff = this.healBonus;
            this.target.healBoostEnd = Date.now() + this.buffDuration;

            // Efeito visual épico
            this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                this.target.getCenterX(),
                this.target.getCenterY() - 25,
                `+${this.heal} 💚 (+15%)`,
                'lime',
                1000
            ));

            this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                this.target.getCenterX(),
                this.target.getCenterY(),
                40,
                400,
                'rgba(0, 255, 100, 0.7)'
            ));

            // Partículas de cura
            for (let i = 0; i < 10; i++) {
                const pAngle = (Math.PI * 2 / 10) * i;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.target.getCenterX() + Math.cos(pAngle) * 20,
                    this.target.getCenterY() + Math.sin(pAngle) * 20,
                    10,
                    'lime',
                    600
                ));
            }

            // Busca próximo alvo
            this.bouncesLeft--;
            if (this.bouncesLeft > 0) {
                this.findNextTarget();
            } else {
                this.isDestroyed = true;
            }
        }
    }

    findNextTarget() {
        let nextTarget = null;
        let closestDist = 250;

        this.gameManager.champions.forEach(ally => {
            if (!this.hitAllies.includes(ally.id) && ally.hp > 0 && ally.hp < ally.maxHp) {
                const dist = Math.hypot(this.x - ally.getCenterX(), this.y - ally.getCenterY());
                if (dist < closestDist) {
                    closestDist = dist;
                    nextTarget = ally;
                }
            }
        });

        if (nextTarget) {
            this.target = nextTarget;
        } else {
            this.isDestroyed = true;
        }
    }

    draw(ctx) {
          // Guard contra valores inválidos
        if (!isFinite(this.x) || !isFinite(this.y)) return;

        // Rastro rosa brilhante
        this.trailParticles.forEach(p => {
            if (p.life > 0) {
                const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 12);
                gradient.addColorStop(0, `rgba(255, 100, 200, ${p.life * 0.8})`);
                gradient.addColorStop(0.5, `rgba(255, 150, 200, ${p.life * 0.5})`);
                gradient.addColorStop(1, 'rgba(255, 100, 200, 0)');
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        // Carta (copas)
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        const gradient = ctx.createLinearGradient(-14, -18, 14, 18);
        gradient.addColorStop(0, 'rgba(255, 100, 200, 1)');
        gradient.addColorStop(0.5, 'rgba(255, 150, 200, 1)');
        gradient.addColorStop(1, 'rgba(255, 50, 150, 1)');

        ctx.fillStyle = gradient;
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 3;
        ctx.shadowColor = 'pink';
        ctx.shadowBlur = 20;

        ctx.beginPath();
        ctx.roundRect(-14, -18, 28, 36, 4);
        ctx.fill();
        ctx.stroke();

        // Símbolo de coração brilhante
        ctx.fillStyle = 'white';
        ctx.font = 'bold 22px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowBlur = 15;
        ctx.shadowColor = 'white';
        ctx.fillText('♥', 0, 0);

        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

// ==============================================
// 💚 CARTA PURIFICADORA (Visual apenas)
// ==============================================
export class GambitPurifyCard extends Projectile {
    constructor(x, y, vx, vy, heal, owner, gameManager) {
        super(x, y, 0, 0, 700, 0, owner);

        this.vx = vx;
        this.vy = vy;
        this.heal = heal;
        this.gameManager = gameManager;
        this.hitAllies = [];
        this.type = 'purifyCard';
        this.radiusCollision = 15;
        this.trailParticles = [];
        this.rotation = 0;
        this.lifeTime = 1200; // 1.2 segundos
        this.spawnTime = Date.now();
    }

    update(deltaTime) {
        // Verifica tempo de vida
        if (Date.now() - this.spawnTime > this.lifeTime) {
            this.isDestroyed = true;
            return;
        }

        this.x += this.vx * (deltaTime / 1000);
        this.y += this.vy * (deltaTime / 1000);
        this.rotation += 0.3;

        // Rastro
        this.trailParticles.push({ x: this.x, y: this.y, life: 1 });
        if (this.trailParticles.length > 10) this.trailParticles.shift();
        this.trailParticles.forEach(p => p.life -= 0.08);

        // Sai da tela
        const canvas = this.gameManager.canvas;
        if (this.x < -50 || this.x > canvas.width + 50 || this.y < -50 || this.y > canvas.height + 50) {
            this.isDestroyed = true;
        }
    }

    draw(ctx) {
        // Rastro cyan brilhante
        this.trailParticles.forEach(p => {
            if (p.life > 0) {
                const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 10);
                gradient.addColorStop(0, `rgba(0, 255, 255, ${p.life})`);
                gradient.addColorStop(0.5, `rgba(0, 220, 220, ${p.life * 0.6})`);
                gradient.addColorStop(1, 'rgba(0, 200, 200, 0)');
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        const gradient = ctx.createLinearGradient(-12, -16, 12, 16);
        gradient.addColorStop(0, 'rgba(0, 255, 255, 1)');
        gradient.addColorStop(0.5, 'rgba(0, 220, 220, 1)');
        gradient.addColorStop(1, 'rgba(0, 200, 200, 1)');

        ctx.fillStyle = gradient;
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        ctx.shadowColor = 'cyan';
        ctx.shadowBlur = 18;

        ctx.beginPath();
        ctx.roundRect(-12, -16, 24, 32, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'white';
        ctx.font = 'bold 18px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowBlur = 12;
        ctx.fillText('✨', 0, 0);

        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

// ⚡️ Projétil Reality Erasure (Feixe de Distorção)
export class RealityErasureProjectile extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, ownerId, gameManager) {
        super(x, y, targetX, targetY, speed, damage, ownerId, gameManager);
        this.width = 15; // Largura do feixe
        this.height = 15;
        this.color = 'red';
        this.lifeTime = 300; // Dura um pouco mais para dar tempo de ver o feixe
        this.maxLifeTime = this.lifeTime;
        this.angle = Math.atan2(this.vy, this.vx); // Ângulo para desenhar
    }

    // ⭐ NOVO: Método de Impacto
    onHit(target) {
        // Aciona o efeito visual de "colapso da realidade" no alvo
        if (this.gameManager.RealityEraseImpactEffect) {
            this.gameManager.effects.push(new this.gameManager.RealityEraseImpactEffect(
                target.getCenterX(),
                target.getCenterY(),
                30, // Raio pequeno
                300 // Duração curta
            ));
        }
    }

    update(deltaTime) {
        super.update(deltaTime);

        // Cria rastro de calor tremulante (partículas de fumaça/plasma)
        if (this.gameManager && this.gameManager.effects && this.gameManager.AuraFireParticleEffect) {
            if (Math.random() < 0.6) { // Gera bastante rastro
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.x,
                    this.y,
                    3, // Tamanho pequeno
                    100, // Duração bem curta (efeito de fumaça rápida)
                    'rgba(255, 0, 100, 0.6)', // Cor do Caos
                    true, // Flutua
                    'rgba(255, 0, 0, 0.1)' // Cor do miolo (plasma)
                ));
            }
        }
    }

    draw(ctx) {
        ctx.save();

        // Foco no brilho e cor do Caos
        ctx.shadowBlur = 15;
        ctx.shadowColor = 'magenta';

        // Calcula a borda do "feixe torcido"
        const travelDistance = (this.maxLifeTime - this.lifeTime) * this.speed;
        const wave = Math.sin(travelDistance / 20) * 5; // Simula a oscilação/torção

        // Desenha a "rachadura brilhante" (o feixe principal)
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle); // Rotaciona para alinhar com a direção de movimento

        // Desenha o corpo do feixe (retângulo que some e balança)
        ctx.fillStyle = `rgba(255, 105, 180, ${this.lifeTime / this.maxLifeTime})`; // Rosa quente
        ctx.fillRect(-this.width / 2, -this.width / 4 + wave, this.width, this.height / 2);

        // Desenha o núcleo de energia (vermelho denso)
        ctx.fillStyle = `rgba(255, 0, 0, ${this.lifeTime / this.maxLifeTime})`;
        ctx.fillRect(-this.width / 2, -this.width / 8, this.width, this.height / 4);

        ctx.restore();
    }
}

// 🔫 PROJÉTIL DA PISTOLA DO NICK FURY
// Apague as linhas 3057–3084 do projectiles.js (a classe NickFuryBullet antiga)
// e cole este código exatamente no lugar:

export class NickFuryBullet extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, owner, gameManager) {
        super(x, y, targetX, targetY, speed, damage, owner, 'nickfurybullet', 6, gameManager);
        this.angle    = Math.atan2(targetY - y, targetX - x);
        this.rotation = this.angle;
        this.spawnTime = Date.now();

        this.trail = [];
        this.trailMaxLen = 10;

        this.sparks = Array.from({ length: 5 }, (_, i) => ({
            offset: (i / 5) * Math.PI * 2,
            dist:   5 + Math.random() * 3,
            size:   1 + Math.random() * 1.5,
        }));
    }

    update(deltaTime) {
        this.trail.push({ x: this.x, y: this.y, t: Date.now() });
        if (this.trail.length > this.trailMaxLen) this.trail.shift();
        this.rotation += 0.12 * (deltaTime / (1000 / 60));
        super.update(deltaTime);
    }

    draw(ctx) {
        const now = Date.now();
        ctx.save();

        // Rastro de partículas digitais
        for (let i = 0; i < this.trail.length; i++) {
            const pt    = this.trail[i];
            const age   = (now - pt.t) / 120;
            const alpha = (1 - age) * (i / this.trail.length) * 0.7;
            if (alpha <= 0) continue;
            const r = (1 - age) * 3.5 * (i / this.trail.length);
            ctx.globalAlpha = alpha;
            ctx.fillStyle   = '#00aaff';
            ctx.shadowColor = '#00ccff';
            ctx.shadowBlur  = 6;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Linha energética do rastro
        if (this.trail.length > 1) {
            const oldest = this.trail[0];
            const age    = (now - oldest.t) / 120;
            ctx.globalAlpha = (1 - age) * 0.35;
            ctx.strokeStyle = '#0088ff';
            ctx.lineWidth   = 2.5;
            ctx.lineCap     = 'round';
            ctx.shadowColor = '#00aaff';
            ctx.shadowBlur  = 8;
            ctx.beginPath();
            ctx.moveTo(oldest.x, oldest.y);
            for (let i = 1; i < this.trail.length; i++) {
                ctx.lineTo(this.trail[i].x, this.trail[i].y);
            }
            ctx.stroke();
        }

        // Faíscas elétricas girando
        const sparkFlicker = 0.6 + 0.4 * Math.sin(now / 40);
        for (const sp of this.sparks) {
            const a  = sp.offset + this.rotation;
            const sx = this.x + Math.cos(a) * sp.dist;
            const sy = this.y + Math.sin(a) * sp.dist;
            ctx.globalAlpha = sparkFlicker * 0.75;
            ctx.strokeStyle = '#66ddff';
            ctx.lineWidth   = 0.8;
            ctx.shadowColor = '#00aaff';
            ctx.shadowBlur  = 5;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(sx, sy);
            ctx.stroke();
            ctx.globalAlpha = sparkFlicker * 0.9;
            ctx.fillStyle   = '#aaeeff';
            ctx.shadowBlur  = 4;
            ctx.beginPath();
            ctx.arc(sx, sy, sp.size, 0, Math.PI * 2);
            ctx.fill();
        }

        // Halo azul externo
        ctx.globalAlpha = 0.45;
        const haloGrad  = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 11);
        haloGrad.addColorStop(0, 'rgba(0, 160, 255, 0.6)');
        haloGrad.addColorStop(1, 'rgba(0,  80, 200, 0)');
        ctx.fillStyle  = haloGrad;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 11, 0, Math.PI * 2);
        ctx.fill();

        // Núcleo azul intenso
        ctx.globalAlpha = 1;
        const coreGrad  = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 6);
        coreGrad.addColorStop(0,   'rgba(255, 255, 255, 1)');
        coreGrad.addColorStop(0.4, 'rgba(100, 200, 255, 1)');
        coreGrad.addColorStop(1,   'rgba(0,   100, 220, 0.8)');
        ctx.fillStyle   = coreGrad;
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur  = 16;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

// 🔫 RAJADA DO QUINJET
export class QuinjetBullet extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, owner, gameManager) {
        super(x, y, targetX, targetY, speed, damage, owner, 'quinjetbullet', 3, gameManager);
        this.color = 'rgba(255, 200, 50, 0.9)';
    }

    draw(ctx) {
        ctx.save();
        ctx.fillStyle = this.color;
        ctx.shadowColor = 'orange';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

// 🚀 MÍSSIL DO QUINJET
export class QuinjetMissile extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, explosionRadius, owner, gameManager) {
        super(x, y, targetX, targetY, speed, damage, owner, 'quinjetmissile', 6, gameManager);
        this.explosionRadius = explosionRadius;
        this.rotation = Math.atan2(targetY - y, targetX - x);
        this.trailParticles = [];
    }

    update(deltaTime) {
        super.update(deltaTime);

        // Trail de fumaça
        if (Math.random() < 0.3) {
            this.trailParticles.push({
                x: this.x,
                y: this.y,
                life: 1,
                size: 4 + Math.random() * 3
            });
        }

        this.trailParticles = this.trailParticles.filter(p => {
            p.life -= 0.03;
            return p.life > 0;
        });
    }

    onHit(target) {
        // Dano em área
        this.gameManager.enemies.forEach(enemy => {
            const dist = Math.hypot(this.x - enemy.getCenterX(), this.y - enemy.getCenterY());
            if (dist < this.explosionRadius) {
                enemy.takeDamage(this.damage, this.owner);
            }
        });

        // Explosão
        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.x, this.y, this.explosionRadius, 500, 'rgba(255, 150, 0, 0.9)'
        ));
    }

    draw(ctx) {
        ctx.save();

        // Trail
        this.trailParticles.forEach(p => {
            ctx.fillStyle = `rgba(150, 150, 150, ${p.life * 0.6})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        });

        // Míssil
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        // Corpo
        ctx.fillStyle = 'rgba(80, 80, 80, 0.9)';
        ctx.fillRect(-8, -3, 16, 6);

        // Ponta
        ctx.fillStyle = 'rgba(255, 100, 0, 0.9)';
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(12, -4);
        ctx.lineTo(12, 4);
        ctx.closePath();
        ctx.fill();

        // Chama
        const flameSize = 6 + Math.sin(Date.now() / 50) * 2;
        ctx.fillStyle = 'rgba(255, 200, 0, 0.8)';
        ctx.beginPath();
        ctx.arc(-8, 0, flameSize, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}


/**
 * Projétil de Campo de Força da Mulher Invisível
 * - Atravessa inimigos causando dano
 * - Atravessa aliados curando-os (50% do dano)
 * - Retorna ao dono após 400px de distância
 * - Possui trail de partículas ciano
 */
export class ForceFieldOrb {
    constructor(x, y, targetX, targetY, speed, damage, owner, gameManager) {
        // Configura propriedades básicas
        this.x = x;
        this.y = y;
        this.radius = 10;
        this.damage = damage;
        this.owner = owner;
        this.type = 'forceFieldOrb';
        this.gameManager = gameManager;

        // ✅ CALCULA VELOCIDADE
        const dx = targetX - x;
        const dy = targetY - y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // Previne divisão por zero
        if (distance < 1) {
            this.vx = speed;
            this.vy = 0;
        } else {
            this.vx = (dx / distance) * speed;
            this.vy = (dy / distance) * speed;
        }

        // Propriedades específicas da orb
        this.maxDistance = 400;
        this.traveledDistance = 0;
        this.returning = false;
        this.hitEnemies = [];
        this.hitAllies = [];
        this.trailParticles = [];
        this.maxTrailLength = 20;

        this.lastDistToOwner = Infinity; // 🔵 ADICIONE ESTA LINHA

        console.log('✅ ForceFieldOrb criado:', {
            pos: `(${this.x.toFixed(0)}, ${this.y.toFixed(0)})`,
            target: `(${targetX.toFixed(0)}, ${targetY.toFixed(0)})`,
            vel: `(${this.vx.toFixed(0)}, ${this.vy.toFixed(0)})`,
            speed: speed
        });
    }


update(deltaTime) {
    // ✅ VALIDAÇÃO: Verifica deltaTime
    if (!isFinite(deltaTime) || deltaTime <= 0 || deltaTime > 1000) {
        return;
    }

    const dt = deltaTime / 1000;

    // ✅ VALIDAÇÃO: Verifica velocidades
    if (!isFinite(this.vx) || !isFinite(this.vy)) {
        return;
    }

    // ===========================
    // MOVIMENTO
    // ===========================
    const newX = this.x + this.vx * dt;
    const newY = this.y + this.vy * dt;

    if (!isFinite(newX) || !isFinite(newY)) {
        return;
    }

    this.x = newX;
    this.y = newY;

    // Calcula distância percorrida
    const frameDist = Math.hypot(this.vx * dt, this.vy * dt);

    if (!this.returning) {
        this.traveledDistance += frameDist;

        // Chegou na distância máxima?
        if (this.traveledDistance >= this.maxDistance) {
            this.returning = true;

            // Calcula ângulo para voltar
            const dx = this.owner.getCenterX() - this.x;
            const dy = this.owner.getCenterY() - this.y;
            const angle = Math.atan2(dy, dx);

            const currentSpeed = Math.hypot(this.vx, this.vy);
            this.vx = Math.cos(angle) * currentSpeed;
            this.vy = Math.sin(angle) * currentSpeed;
        }
    }

    // EM obr.js - SUBSTITUA a seção "Se está retornando":

    // Se está retornando, verifica se chegou
    if (this.returning) {
        const ownerX = this.owner.getCenterX();
        const ownerY = this.owner.getCenterY();
        const distToOwner = Math.hypot(ownerX - this.x, ownerY - this.y);
        
        // 🔵 VERIFICA SE ESTÁ SE APROXIMANDO OU AFASTANDO
        if (distToOwner > this.lastDistToOwner) {
            this.isDestroyed = true;
            return;
        }
        
        if (distToOwner < 30) {
            this.isDestroyed = true;
            return;
        }
        
        // Atualiza última distância
        this.lastDistToOwner = distToOwner;
    }

    // ===========================
    // COLISÃO COM INIMIGOS (DANO)
    // ===========================
    if (this.gameManager && this.gameManager.enemies) {
        this.gameManager.enemies.forEach(enemy => {
            if (this.hitEnemies.includes(enemy.id)) return;
            
            const dist = Math.hypot(
                this.x - enemy.getCenterX(),
                this.y - enemy.getCenterY()
            );
            
            if (dist < this.radius + enemy.radius) {
                // Aplica dano
                enemy.takeDamage(this.damage, this.owner);
                this.hitEnemies.push(enemy.id);
                
                // Efeito visual de impacto
                if (this.gameManager.effects) {
                    this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                        enemy.getCenterX(),
                        enemy.getCenterY(),
                        25,
                        'cyan',
                        500
                    ));
                    
                    this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                        enemy.getCenterX(),
                        enemy.getCenterY() - 20,
                        Math.round(this.damage).toString(),
                        'cyan',
                        600
                    ));
                }
                
                // 🔵 RETORNA IMEDIATAMENTE APÓS ACERTAR O PRIMEIRO INIMIGO
                if (!this.returning) {
                    this.returning = true;
                    
                    // Calcula ângulo para voltar à Sue
                    const dx = this.owner.getCenterX() - this.x;
                    const dy = this.owner.getCenterY() - this.y;
                    const angle = Math.atan2(dy, dx);
                    
                    const currentSpeed = Math.hypot(this.vx, this.vy);
                    this.vx = Math.cos(angle) * currentSpeed;
                    this.vy = Math.sin(angle) * currentSpeed;
                    
                    console.log('🔵 Orb acertou inimigo! Retornando para Sue Storm...');
                }
            }
        });
    }

    // ===========================
    // COLISÃO COM ALIADOS (CURA)
    // ===========================
    if (this.gameManager && this.gameManager.champions) {
        this.gameManager.champions.forEach(ally => {
            if (this.hitAllies.includes(ally.id)) return;
            if (ally.hp >= ally.maxHp) return;

            const dist = Math.hypot(
                this.x - ally.getCenterX(),
                this.y - ally.getCenterY()
            );

            if (dist < this.radius + (ally.width / 2)) {
                const healAmount = this.damage * 0.5;
                ally.hp = Math.min(ally.maxHp, ally.hp + healAmount);
                this.hitAllies.push(ally.id);

                if (this.gameManager.effects) {
                    this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                        ally.getCenterX(),
                        ally.getCenterY(),
                        25,
                        'lime',
                        500
                    ));

                    this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                        ally.getCenterX(),
                        ally.getCenterY() - 20,
                        '+' + Math.round(healAmount).toString(),
                        'lime',
                        600
                    ));
                }
            }
        });
    }

// DEPOIS:
// ===========================
// PARTÍCULAS DA CAUDA (limitado por tempo)
// ===========================
const nowTrail = Date.now();
if (!this._lastTrailTime || nowTrail - this._lastTrailTime > 30) {
    this._lastTrailTime = nowTrail;
    this.trailParticles.push({
        x: this.x,
        y: this.y,
        size: 7,
        alpha: 1,
        life: 1
    });
}

if (this.trailParticles.length > this.maxTrailLength) {
    this.trailParticles.shift();
}

this.trailParticles = this.trailParticles.filter(p => {
    p.life -= 0.06;
    p.alpha = p.life;
    p.size *= 0.96;
    return p.life > 0;
});

    return;
}

    draw(ctx) {
        if (!isFinite(this.x) || !isFinite(this.y)) return;

        const safeRadius = 10;

        ctx.save();

        // CAUDA
        this.trailParticles.forEach(p => {
            if (!isFinite(p.x) || !isFinite(p.y) || p.size <= 0) return;

            try {
                const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
                gradient.addColorStop(0, `rgba(150, 200, 255, ${p.alpha * 0.8})`);
                gradient.addColorStop(0.5, `rgba(100, 180, 255, ${p.alpha * 0.5})`);
                gradient.addColorStop(1, `rgba(80, 150, 255, 0)`);

                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            } catch (e) { }
        });

        // ORB
        try {
            const orbGradient = ctx.createRadialGradient(
                this.x, this.y, 0,
                this.x, this.y, safeRadius
            );
            orbGradient.addColorStop(0, 'rgba(200, 230, 255, 0.9)');
            orbGradient.addColorStop(0.4, 'rgba(120, 180, 255, 0.7)');
            orbGradient.addColorStop(0.8, 'rgba(80, 140, 255, 0.5)');
            orbGradient.addColorStop(1, 'rgba(60, 120, 255, 0.2)');

            ctx.shadowColor = 'rgba(100, 180, 255, 0.8)';
            ctx.shadowBlur = 15;
            ctx.fillStyle = orbGradient;
            ctx.beginPath();
            ctx.arc(this.x, this.y, safeRadius, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(180, 220, 255, 0.8)';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            // ANEL
            const time = Date.now() / 1000;
            const pulseSize = 2 + Math.sin(time * 10) * 1;
            const pulseAlpha = 0.5 + Math.sin(time * 10) * 0.3;

            ctx.strokeStyle = `rgba(150, 200, 255, ${pulseAlpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(this.x, this.y, safeRadius + pulseSize, 0, Math.PI * 2);
            ctx.stroke();
        } catch (e) { }

        ctx.restore();
    }
}


// ====================================
// 🔥 FIRE CLUSTER PROJECTILE COM DEBUG COMPLETO
// ====================================
// Substitua a classe FireClusterProjectile por esta versão

export class FireClusterProjectile extends Projectile {
    constructor(x, y, angle, damage, speed, owner, gameManagerInstance) {
        // Calcular targetX e targetY baseado no ângulo
        const distance = 500; // Distância que o projétil vai percorrer
        const targetX = x + Math.cos(angle) * distance;
        const targetY = y + Math.sin(angle) * distance;
        
        super(x, y, targetX, targetY, speed, damage, owner, 'fire', 10, gameManagerInstance);
        
        this.owner = owner;
        this.angle = angle;
        this.radius = 10;
        this.trail = [];
        this.maxTrailLength = 10;
        
        // Partículas orbitando
        this.particles = [];
        for (let i = 0; i < 4; i++) {
            this.particles.push({
                offsetX: (Math.random() - 0.5) * 8,
                offsetY: (Math.random() - 0.5) * 8,
                life: 1.0
            });
        }
    }
    
    update(deltaTime) {
        // Movimento usando o ângulo
        const distance = this.speed * (deltaTime / 1000);
        this.x += Math.cos(this.angle) * distance;
        this.y += Math.sin(this.angle) * distance;
        
        // Atualizar targetX e targetY para o super
        this.targetX = this.x + Math.cos(this.angle) * 100;
        this.targetY = this.y + Math.sin(this.angle) * 100;
        
        // Rastro
        this.trail.push({ 
            x: this.x, 
            y: this.y,
            life: 1.0
        });
        
        if (this.trail.length > this.maxTrailLength) {
            this.trail.shift();
        }
        
        this.trail.forEach(t => t.life -= 0.05);
        
        // Partículas
        this.particles.forEach(p => p.life -= 0.03);
        
        // Verificar colisão
        return this.checkEnemyCollision();
    }
    
    checkEnemyCollision() {
        if (!this.gameManager || !this.gameManager.enemies) {
            return false;
        }
        
        for (let i = 0; i < this.gameManager.enemies.length; i++) {
            const enemy = this.gameManager.enemies[i];
            if (!enemy || enemy.hp <= 0) continue;
            
            const dx = this.x - enemy.getCenterX();
            const dy = this.y - enemy.getCenterY();
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < this.radius + 15) {
                // 💥 ACERTOU!
                enemy.takeDamage(this.damage, this.owner);
                
                // 🔥 EXPLOSÃO
                if (this.gameManager.effects) {
                    // Explosão central
                    this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                        this.x,
                        this.y,
                        40,
                        20,
                        700
                    ));
                    
                    // Anel de partículas
                    for (let j = 0; j < 12; j++) {
                        const particleAngle = (Math.PI * 2 / 12) * j;
                        const dist = 20 + Math.random() * 15;
                        
                        this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                            this.x + Math.cos(particleAngle) * dist,
                            this.y + Math.sin(particleAngle) * dist,
                            15,
                            5,
                            500
                        ));
                    }
                    
                    // Texto de dano
                    this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                        enemy.getCenterX(),
                        enemy.getCenterY() - 25,
                        `🔥 ${Math.round(this.damage)}`,
                        'orange',
                        800
                    ));
                }
                
                return false;
            }
        }
        
        // Remove se saiu da tela
        if (this.x < -50 || this.x > 1000 || this.y < -50 || this.y > 800) {
            return false;
        }
        
        return true;
    }
    
    draw(ctx) {
        if (!ctx || isNaN(this.x) || isNaN(this.y)) return;
        
        ctx.save();
        
        // ====================================
        // 1. RASTRO DE FOGO/FUMAÇA
        // ====================================
        this.trail.forEach((point, index) => {
            if (point.life <= 0) return;
            
            const progress = index / this.trail.length;
            const alpha = point.life * 0.7;
            const size = progress * this.radius * 1.2;
            
            const gradient = ctx.createRadialGradient(
                point.x, point.y, 0,
                point.x, point.y, size
            );
            
            if (progress > 0.7) {
                gradient.addColorStop(0, `rgba(255, 255, 0, ${alpha})`);
                gradient.addColorStop(0.5, `rgba(255, 150, 0, ${alpha * 0.7})`);
                gradient.addColorStop(1, `rgba(255, 0, 0, 0)`);
            } else {
                gradient.addColorStop(0, `rgba(255, 100, 0, ${alpha})`);
                gradient.addColorStop(0.5, `rgba(150, 50, 0, ${alpha * 0.5})`);
                gradient.addColorStop(1, `rgba(50, 20, 0, 0)`);
            }
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
            ctx.fill();
        });
        
        // ====================================
        // 2. HALO EXTERNO
        // ====================================
        const haloGradient = ctx.createRadialGradient(
            this.x, this.y, 0,
            this.x, this.y, this.radius * 2
        );
        haloGradient.addColorStop(0, 'rgba(255, 200, 0, 0.3)');
        haloGradient.addColorStop(0.5, 'rgba(255, 100, 0, 0.2)');
        haloGradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
        
        ctx.fillStyle = haloGradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * 2, 0, Math.PI * 2);
        ctx.fill();
        
        // ====================================
        // 3. BOLA DE FOGO (3 camadas)
        // ====================================
        
        // Camada vermelha externa
        ctx.shadowColor = 'red';
        ctx.shadowBlur = 20;
        ctx.fillStyle = 'rgba(255, 0, 0, 0.7)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Camada laranja
        ctx.shadowBlur = 15;
        ctx.shadowColor = 'orange';
        ctx.fillStyle = 'rgba(255, 150, 0, 0.9)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * 0.7, 0, Math.PI * 2);
        ctx.fill();
        
        // Núcleo amarelo
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'yellow';
        ctx.fillStyle = 'rgba(255, 255, 100, 1)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * 0.4, 0, Math.PI * 2);
        ctx.fill();
        
        // ====================================
        // 4. PARTÍCULAS ORBITANDO
        // ====================================
        ctx.shadowBlur = 0;
        this.particles.forEach(p => {
            if (p.life <= 0) return;
            
            const px = this.x + p.offsetX;
            const py = this.y + p.offsetY;
            
            ctx.fillStyle = `rgba(255, 150, 0, ${p.life * 0.8})`;
            ctx.beginPath();
            ctx.arc(px, py, 3, 0, Math.PI * 2);
            ctx.fill();
        });
        
        // ====================================
        // 5. BORDA
        // ====================================
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255, 200, 0, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.restore();
    }
}

// ═══════════════════════════════════════════════════════
// CÓDIGO 1: Adicionar em projectiles.js — FINAL DO ARQUIVO
// Cole ANTES do último "}" do arquivo
// ═══════════════════════════════════════════════════════

export class HerbieFlaskProjectile {
    constructor(x, y, targetChampion, damage, isHeal, owner, gameManager) {
        this.x = x;
        this.y = y;
        this.targetChampion = targetChampion; // campeão alvo para cura
        this.damage = damage;
        this.isHeal = isHeal;
        this.owner = owner;
        this.gameManager = gameManager;
        this.type = 'herbieFlask';
        this.isExpired = false;
        this.radius = 9;

        // Velocidade do frasco
        const speed = 220;
        const dx = targetChampion.getCenterX() - x;
        const dy = targetChampion.getCenterY() - y;
        const dist = Math.hypot(dx, dy) || 1;
        this.vx = (dx / dist) * speed;
        this.vy = (dy / dist) * speed;

        // Visual: rotação do tubo de ensaio
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 8;

        // Trilha de partículas
        this.trail = [];
    }

    update(deltaTime) {
        if (this.isExpired) return false;
        const dt = deltaTime / 1000;

        // Trilha
        this.trail.push({ x: this.x, y: this.y, life: 1.0 });
        for (const p of this.trail) p.life -= dt * 4;
        this.trail = this.trail.filter(p => p.life > 0);

        // Movimento
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.rotation += this.rotationSpeed * dt;

        // Redirecionamento suave ao alvo (se ainda existir)
        if (this.targetChampion && this.targetChampion.hp > 0) {
            const tx = this.targetChampion.getCenterX();
            const ty = this.targetChampion.getCenterY();
            const ddx = tx - this.x;
            const ddy = ty - this.y;
            const d = Math.hypot(ddx, ddy);
            const speed = Math.hypot(this.vx, this.vy);
            if (d < 8) {
                // Acertou!
                this._onHit();
                return false;
            }
            // Leve correção de trajetória
            this.vx += (ddx / d) * speed * 0.08;
            this.vy += (ddy / d) * speed * 0.08;
            const newSpeed = Math.hypot(this.vx, this.vy);
            if (newSpeed > 0) {
                this.vx = (this.vx / newSpeed) * speed;
                this.vy = (this.vy / newSpeed) * speed;
            }
        } else {
            // Alvo morto, expira
            this.isExpired = true;
            return false;
        }

        return true;
    }

_onHit() {
    const target = this.targetChampion;
    if (!target) { this.isExpired = true; return; }

    const gm = this.gameManager;
    if (!gm) { this.isExpired = true; return; }

    const isFullHp = target.hp >= target.maxHp;

    if (!isFullHp) {
        target.hp = Math.min(target.maxHp, target.hp + 20);
        try {
            gm.effects?.push(new gm.TextPopEffect(
                target.getCenterX(), target.getCenterY() - 30,
                `⚗️ +20 HP`, '#44ff88', 1200
            ));
        } catch(e) { console.warn('Flask heal effect error:', e); }
    } else {
        target.damageBoostBuff = (target.damageBoostBuff || 0) + 0.20;
        setTimeout(() => {
            if (target) target.damageBoostBuff = Math.max(0, (target.damageBoostBuff || 0) - 0.20);
        }, 8000);
        try {
            gm.effects?.push(new gm.TextPopEffect(
                target.getCenterX(), target.getCenterY() - 30,
                '⚗️ OVERDRIVE +20%', '#ffaa22', 1400
            ));
        } catch(e) { console.warn('Flask buff effect error:', e); }
    }

    this.isExpired = true;
}
    draw(ctx) {
        if (this.isExpired) return;

        // Trilha verde/vermelha
        for (const p of this.trail) {
            ctx.save();
            ctx.globalAlpha = p.life * 0.5;
            ctx.fillStyle = this.isHeal ? '#44ff88' : '#ff4444';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        // ── Tubo de ensaio ──
        const w = 7, h = 16;

        // Sombra/brilho
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.isHeal ? '#44ff88' : '#ff6644';

        // Corpo do tubo (transparente)
        ctx.strokeStyle = '#cce8ff';
        ctx.lineWidth = 1.5;
        ctx.fillStyle = this.isHeal ? 'rgba(40,255,100,0.85)' : 'rgba(200,30,30,0.85)';

        // Fundo arredondado
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2 + 4, w, h - 4, [0, 0, 4, 4]);
        ctx.fill();
        ctx.stroke();

        // Boca do tubo
        ctx.fillStyle = 'rgba(180,220,255,0.9)';
        ctx.strokeStyle = '#99bbdd';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.rect(-w / 2 - 1, -h / 2, w + 2, 5);
        ctx.fill();
        ctx.stroke();

        // Bolhinhas dentro do líquido
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.shadowBlur = 0;
        for (let i = 0; i < 3; i++) {
            const bx = (Math.sin(Date.now() / 300 + i * 2) * 2);
            const by = (i * 4 - 4);
            ctx.beginPath();
            ctx.arc(bx, by, 1.5 - i * 0.3, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}

export class SueSpikeComet {
    /**
     * Cometa azul que carrega espinho do HERBIE e atinge o inimigo mais forte.
     * Aumenta velocidade e dano quanto mais percorre.
     */
    constructor(x, y, targetEnemy, baseDamage, owner, gameManager, cometIndex = 0) {
        this.x = x;
        this.y = y;
        this.targetEnemy = targetEnemy;
        this.baseDamage = baseDamage;
        this.owner = owner;
        this.gameManager = gameManager;
        this.cometIndex = cometIndex; // 0, 1 ou 2 (qual dos 3 cometas)
        this.type = 'sueSpikeComet';
        this.isExpired = false;
        this.radius = 10;

        // Velocidade base: aumenta com distância percorrida
        this.baseSpeed = 280 + cometIndex * 30;
        this.currentSpeed = this.baseSpeed;
        this.distanceTraveled = 0;
        this.totalDamage = baseDamage; // será escalado com a distância

        const dx = targetEnemy.getCenterX() - x;
        const dy = targetEnemy.getCenterY() - y;
        const dist = Math.hypot(dx, dy) || 1;
        this.vx = (dx / dist) * this.currentSpeed;
        this.vy = (dy / dist) * this.currentSpeed;

        this.trail = [];
        this.rotation = 0;
    }

    update(deltaTime) {
        if (this.isExpired) return false;
        const dt = deltaTime / 1000;

        // Trilha de cometa
        this.trail.push({ x: this.x, y: this.y, life: 1.0, size: 8 + Math.random() * 4 });
        for (const p of this.trail) p.life -= dt * 5;
        this.trail = this.trail.filter(p => p.life > 0);

        // Movimento
        const frameDist = this.currentSpeed * dt;
        this.distanceTraveled += frameDist;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Aumenta velocidade e dano com a distância
        const distBonus = Math.min(this.distanceTraveled / 300, 2.0);
        this.currentSpeed = this.baseSpeed * (1 + distBonus * 0.4);
        this.totalDamage = this.baseDamage * (1 + distBonus * 0.5);

        // Redirecionamento ao alvo (se ainda vivo)
        if (this.targetEnemy && this.targetEnemy.hp > 0) {
            const tx = this.targetEnemy.getCenterX();
            const ty = this.targetEnemy.getCenterY();
            const ddx = tx - this.x;
            const ddy = ty - this.y;
            const d = Math.hypot(ddx, ddy);
            if (d < 14) {
                this._onHit();
                return false;
            }
            // Correção de trajetória
            this.vx = (ddx / d) * this.currentSpeed;
            this.vy = (ddy / d) * this.currentSpeed;
        } else {
            // Sem alvo
            this.isExpired = true;
            return false;
        }

        // Expirar se viajou muito longe sem acertar
        if (this.distanceTraveled > 2000) {
            this.isExpired = true;
            return false;
        }

        return true;
    }

    _onHit() {
        const target = this.targetEnemy;
        if (!target) return;

        const finalDmg = Math.round(this.totalDamage);
        target.takeDamage(finalDmg, this.owner);

        // Explosão de impacto azul
        this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
            target.getCenterX(), target.getCenterY(), 55 + this.cometIndex * 10, 500
        ));
        this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
            target.getCenterX(), target.getCenterY(), 35, '#33aaff', 700
        ));
        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            target.getCenterX(), target.getCenterY() - 25 - this.cometIndex * 15,
            `💠 -${finalDmg}`, '#33ccff', 1000
        ));

        this.isExpired = true;
    }

    draw(ctx) {
        if (this.isExpired) return;

        // Trilha de cometa
        for (let i = 0; i < this.trail.length; i++) {
            const p = this.trail[i];
            const alpha = p.life * 0.7;
            const sz = p.size * p.life;
            ctx.save();
            ctx.globalAlpha = alpha;
            // Gradiente azul → ciano
            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, sz);
            grad.addColorStop(0, `rgba(100, 200, 255, ${alpha})`);
            grad.addColorStop(1, `rgba(0, 80, 180, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, sz, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Núcleo do cometa
        ctx.save();
        ctx.shadowBlur = 20;
        ctx.shadowColor = '#55ccff';

        // Corpo brilhante
        const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.3, '#88ddff');
        grad.addColorStop(0.7, '#2288cc');
        grad.addColorStop(1, 'rgba(0, 80, 160, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();

        // Borda do espinho visível no centro
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
            const a = (Math.PI / 4) + (i * Math.PI / 2) + (Date.now() / 300);
            ctx.moveTo(this.x + Math.cos(a) * 2, this.y + Math.sin(a) * 2);
            ctx.lineTo(this.x + Math.cos(a) * 7, this.y + Math.sin(a) * 7);
        }
        ctx.stroke();

        ctx.restore();
    }
}


// ============================================================
// 🤖 ULTRON — Projétil de Energia Digital (UltronEnergyOrb)
// ============================================================
export class UltronEnergyOrb extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, owner, gameManagerInstance) {
        super(x, y, targetX, targetY, speed, damage, owner, 'ultronEnergyOrb', 8, gameManagerInstance);

        this.spawnTime = Date.now();
        this.lifespan = 3000;

        // Rastro de partículas digitais
        this.trail = [];
        this.trailTimer = 0;

        // Rotação das linhas tecnológicas internas
        this.innerRotation = 0;

        // Anel de carregamento (apenas para referência visual do drone — não usado aqui)
        this.chargeRing = 0;
    }

    update(deltaTime) {
        if (Date.now() - this.spawnTime > this.lifespan) {
            this.isDestroyed = true;
            return;
        }

        super.update(deltaTime);

        this.innerRotation += (deltaTime / 1000) * 6;

        // Gera rastro de fragmentos digitais
        this.trailTimer += deltaTime;
        if (this.trailTimer > 25) {
            this.trailTimer = 0;
            const angle = Math.atan2(this.targetY - this.y, this.targetX - this.x);
            const back = angle + Math.PI;

            // Fragmentos geométricos pequenos
            for (let i = 0; i < 2; i++) {
                const spread = (Math.random() - 0.5) * 10;
                const perpAngle = back + Math.PI / 2;
                this.trail.push({
                    x: this.x + Math.cos(perpAngle) * spread,
                    y: this.y + Math.sin(perpAngle) * spread,
                    vx: Math.cos(back) * (0.5 + Math.random() * 1.5),
                    vy: Math.sin(back) * (0.5 + Math.random() * 1.5) + (Math.random() - 0.5) * 1,
                    life: 1.0,
                    decay: 0.08 + Math.random() * 0.06,
                    size: 2 + Math.random() * 3,
                    shape: Math.random() > 0.5 ? 'rect' : 'tri'
                });
            }
        }

        // Atualiza fragmentos
        for (let i = this.trail.length - 1; i >= 0; i--) {
            const p = this.trail[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= p.decay;
            if (p.life <= 0) this.trail.splice(i, 1);
        }
    }

    draw(ctx) {
        if (this.isDestroyed) return;

        ctx.save();

        // ─── RASTRO DE FRAGMENTOS DIGITAIS ───────────────────────
        this.trail.forEach(p => {
            ctx.save();
            ctx.globalAlpha = p.life * 0.8;
            ctx.fillStyle = `rgba(255, ${Math.floor(40 * p.life)}, ${Math.floor(40 * p.life)}, ${p.life})`;

            if (p.shape === 'rect') {
                const sz = p.size * p.life;
                ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz * 0.6);
            } else {
                ctx.beginPath();
                ctx.moveTo(p.x, p.y - p.size * p.life);
                ctx.lineTo(p.x + p.size * p.life * 0.866, p.y + p.size * p.life * 0.5);
                ctx.lineTo(p.x - p.size * p.life * 0.866, p.y + p.size * p.life * 0.5);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        });

        // ─── AURA VERMELHA EXTERNA ────────────────────────────────
        const aura = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 20);
        aura.addColorStop(0, 'rgba(255, 30, 0, 0.4)');
        aura.addColorStop(0.5, 'rgba(180, 0, 0, 0.2)');
        aura.addColorStop(1, 'rgba(100, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(this.x, this.y);

        // ─── ESFERA PRINCIPAL COMPRIMIDA ──────────────────────────
        const orb = ctx.createRadialGradient(-2, -2, 1, 0, 0, 8);
        orb.addColorStop(0, 'rgba(255, 230, 200, 1)');   // núcleo branco-quente
        orb.addColorStop(0.25, 'rgba(255, 80, 30, 0.95)');
        orb.addColorStop(0.6, 'rgba(200, 0, 0, 0.9)');
        orb.addColorStop(1, 'rgba(80, 0, 0, 0.7)');

        ctx.shadowColor = '#ff2200';
        ctx.shadowBlur = 16;
        ctx.fillStyle = orb;
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // ─── LINHAS TECNOLÓGICAS GIRANDO ─────────────────────────
        const lineCount = 3;
        for (let i = 0; i < lineCount; i++) {
            const a = this.innerRotation + (Math.PI * 2 / lineCount) * i;
            const x1 = Math.cos(a) * 2;
            const y1 = Math.sin(a) * 2;
            const x2 = Math.cos(a) * 6.5;
            const y2 = Math.sin(a) * 6.5;

            const alpha = 0.7 + Math.sin(this.innerRotation * 3 + i) * 0.25;
            ctx.strokeStyle = `rgba(255, 180, 100, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            // Pequeno ponto na ponta
            ctx.fillStyle = `rgba(255, 255, 200, ${alpha})`;
            ctx.beginPath();
            ctx.arc(x2, y2, 1.2, 0, Math.PI * 2);
            ctx.fill();
        }

        // ─── NÚCLEO PULSANTE ─────────────────────────────────────
        const pulse = 0.7 + Math.sin(Date.now() / 60) * 0.25;
        ctx.fillStyle = `rgba(255, 255, 220, ${pulse})`;
        ctx.beginPath();
        ctx.arc(-1, -1, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
        ctx.restore();
    }
}

export class RepulsorProjectile extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, owner, gameManagerInstance) {
        super(x, y, targetX, targetY, speed, damage, owner, 'repulsor', 8, gameManagerInstance);
        this.spawnTime = Date.now();
        this.trailPoints = []; // Histórico de posições para o rastro
        this.trailMaxLength = 18;
    }
 
    update(deltaTime) {
        // Registra posição atual no rastro ANTES de mover
        this.trailPoints.push({ x: this.x, y: this.y, t: Date.now() });
        if (this.trailPoints.length > this.trailMaxLength) {
            this.trailPoints.shift();
        }
        super.update(deltaTime);
    }
 
    draw(ctx) {
        const now = Date.now();
 
        // ── Rastro de energia com partículas ──────────────────
        for (let i = 0; i < this.trailPoints.length; i++) {
            const pt = this.trailPoints[i];
            const age = (now - pt.t) / 300; // 0→1 em 300ms
            const alpha = (1 - age) * (i / this.trailPoints.length) * 0.8;
            if (alpha <= 0) continue;
 
            const radius = (1 - age) * 5 * (i / this.trailPoints.length);
 
            // Partículas brilhantes azuis no rastro
            if (i % 3 === 0) {
                ctx.save();
                ctx.globalAlpha = alpha * 0.9;
                ctx.fillStyle = '#00ccff';
                ctx.shadowColor = '#00ccff';
                ctx.shadowBlur = 6;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, radius * 0.6, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
 
            // Linha de energia do rastro
            ctx.save();
            ctx.globalAlpha = alpha * 0.5;
            ctx.strokeStyle = '#0088ff';
            ctx.lineWidth = radius * 1.2;
            ctx.lineCap = 'round';
            ctx.shadowColor = '#00aaff';
            ctx.shadowBlur = 8;
            if (i > 0) {
                const prev = this.trailPoints[i - 1];
                ctx.beginPath();
                ctx.moveTo(prev.x, prev.y);
                ctx.lineTo(pt.x, pt.y);
                ctx.stroke();
            }
            ctx.restore();
        }
 
        // ── Distorção térmica (halo externo difuso) ───────────
        ctx.save();
        ctx.globalAlpha = 0.12;
        const heatGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 22);
        heatGrad.addColorStop(0, 'rgba(180, 230, 255, 0.6)');
        heatGrad.addColorStop(1, 'rgba(0,   100, 200, 0)');
        ctx.fillStyle = heatGrad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
 
        // ── Anel intermediário azul elétrico ──────────────────
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#0055ff';
        ctx.shadowColor = '#0088ff';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
 
        // ── Núcleo central branco comprimido ──────────────────
        ctx.save();
        ctx.globalAlpha = 1;
        const coreGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 7);
        coreGrad.addColorStop(0,   'rgba(255, 255, 255, 1)');
        coreGrad.addColorStop(0.4, 'rgba(150, 220, 255, 1)');
        coreGrad.addColorStop(1,   'rgba(0,   100, 255, 0.6)');
        ctx.fillStyle = coreGrad;
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}
 
export class IronManMissile extends Projectile {
    constructor(x, y, targetX, targetY, speed, damage, owner, gameManager) {
        super(x, y, targetX, targetY, speed, damage, owner, 'ironmanMissile', 7, gameManager);
        this.rotation  = Math.atan2(targetY - y, targetX - x);
        this.trail     = [];
        this.trailMax  = 14;
        this.wobble    = 0; // oscilação leve no voo
    }

    update(deltaTime) {
        // Rastro de fumaça/fogo
        this.trail.push({ x: this.x, y: this.y, t: Date.now() });
        if (this.trail.length > this.trailMax) this.trail.shift();

        // Atualiza rotação apontando para o alvo
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        if (Math.hypot(dx, dy) > 5) {
            this.rotation = Math.atan2(dy, dx);
        }

        this.wobble += deltaTime * 0.008;
        super.update(deltaTime);
    }

    draw(ctx) {
        const now = Date.now();
        ctx.save();

        // ── Rastro de fogo/fumaça ──────────────────────────────
        for (let i = 0; i < this.trail.length; i++) {
            const pt    = this.trail[i];
            const age   = (now - pt.t) / 200;
            const frac  = i / this.trail.length;
            const alpha = (1 - age) * frac * 0.75;
            if (alpha <= 0) continue;

            const r = (1 - age) * 5 * frac;

            // Alterna fogo (laranja/amarelo) e fumaça (cinza)
            ctx.globalAlpha = alpha;
            if (frac > 0.5) {
                ctx.fillStyle = age < 0.4
                    ? `rgba(255, ${Math.floor(100 + frac * 100)}, 0, 1)`
                    : `rgba(255, 200, 50, 1)`;
                ctx.shadowColor = '#ff6600';
                ctx.shadowBlur  = 8;
            } else {
                ctx.fillStyle = `rgba(80, 80, 80, 0.7)`;
                ctx.shadowBlur = 0;
            }
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
            ctx.fill();
        }

        // ── Corpo do míssil (rotacionado) ─────────────────────
        ctx.globalAlpha = 1;
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        // Fuselagem — cinza metálico escuro
        ctx.fillStyle = '#2a2a2a';
        ctx.shadowColor = '#ff4400';
        ctx.shadowBlur  = 6;
        ctx.beginPath();
        ctx.roundRect(-9, -2.5, 14, 5, 2);
        ctx.fill();

        // Faixa vermelha S.H.I.E.L.D. no corpo
        ctx.fillStyle = '#cc2200';
        ctx.shadowBlur = 0;
        ctx.fillRect(-4, -2.5, 5, 5);

        // Ponta cônica laranja-quente
        ctx.fillStyle = '#ff5500';
        ctx.shadowColor = '#ff8800';
        ctx.shadowBlur  = 8;
        ctx.beginPath();
        ctx.moveTo(5,    0);
        ctx.lineTo(-1,  -3);
        ctx.lineTo(-1,   3);
        ctx.closePath();
        ctx.fill();

        // Aletas traseiras (2 pequenas)
        ctx.fillStyle = '#555555';
        ctx.shadowBlur = 0;
        // aleta cima
        ctx.beginPath();
        ctx.moveTo(-9, -2.5);
        ctx.lineTo(-13, -6);
        ctx.lineTo(-9, -2.5);
        ctx.lineTo(-7, -2.5);
        ctx.closePath();
        ctx.fill();
        // aleta baixo
        ctx.beginPath();
        ctx.moveTo(-9,  2.5);
        ctx.lineTo(-13,  6);
        ctx.lineTo(-9,  2.5);
        ctx.lineTo(-7,  2.5);
        ctx.closePath();
        ctx.fill();

        // Chama do propulsor (flicker animado)
        const flicker = 0.7 + 0.3 * Math.sin(now / 35 + this.wobble);
        ctx.globalAlpha = flicker;
        const flameGrad = ctx.createRadialGradient(-9, 0, 0, -9, 0, 7 * flicker);
        flameGrad.addColorStop(0,   'rgba(255, 255, 180, 1)');
        flameGrad.addColorStop(0.4, 'rgba(255, 140,   0, 0.9)');
        flameGrad.addColorStop(1,   'rgba(255,  50,   0, 0)');
        ctx.fillStyle = flameGrad;
        ctx.shadowColor = '#ff8800';
        ctx.shadowBlur  = 12;
        ctx.beginPath();
        ctx.ellipse(-9, 0, 7 * flicker, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

export class LokiCloneProjectile extends LokiStaffProjectile {
    constructor(x, y, targetEnemy, speed, damage, owner, gameManagerInstance) {
        super(x, y, targetEnemy.getCenterX(), targetEnemy.getCenterY(), speed, damage, owner, gameManagerInstance);
        this.type = 'lokiCloneProjectile';
        this.trackTarget = targetEnemy; // persegue
        this.lifespan = 3000;
    }

    update(deltaTime) {
        // Atualiza coords do alvo se ainda vivo
        if (this.trackTarget && this.trackTarget.hp > 0 && !this.trackTarget.reachedEnd) {
            this.targetX = this.trackTarget.getCenterX();
            this.targetY = this.trackTarget.getCenterY();
        }
        super.update(deltaTime);
    }
}