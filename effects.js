    // effects.js
    // Define a classe base Effect e subclasses para cada tipo de efeito visual.

    import { Projectile } from './projectiles.js'; // <-- NOVA LINHA
    /**
     * Classe base para todos os efeitos visuais no jogo.
     */
    
    export class Effect {
        constructor(type, x, y, duration, startTime = Date.now()) {
            this.id = Date.now() + Math.random();
            this.type = type;
            this.x = x;
            this.y = y;
            this.duration = duration;
            this.startTime = startTime;
            this.isComplete = false;
        }

        update(deltaTime) {
            const elapsedTime = Date.now() - this.startTime;
            if (elapsedTime > this.duration) {
                this.isComplete = true;
            }
        }

        draw(ctx) {
            // Implementação vazia, subclasses devem sobrescrever
        }

        getProgress() {
            return Math.min((Date.now() - this.startTime) / this.duration, 1);
        }
    }

    export class ChainLightningEffect extends Effect {
        constructor(source, target, duration = 200, segments = 10, spread = 25) {
            super('chainLightning', source.x, source.y, duration);
            this.targetX = target.x;
            this.targetY = target.y;
            this.color = 'cyan';
            this.thickness = 3;
            this.segments = segments;
            this.spread = spread;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = this.color;
            ctx.lineWidth = this.thickness * alpha;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);

            for (let i = 1; i <= this.segments; i++) {
                const ratio = i / this.segments;
                const midX = this.x + (this.targetX - this.x) * ratio;
                const midY = this.y + (this.targetY - this.y) * ratio;
                const angle = Math.atan2(this.targetY - this.y, this.targetX - this.x);
                const perpAngle = angle + Math.PI / 2;
                const offset = (i % 2 === 0 ? 1 : -1) * this.spread * (Math.random() * 0.5 + 0.5);
                
                const nextX = midX + Math.cos(perpAngle) * offset;
                const nextY = midY + Math.sin(perpAngle) * offset;
                
                if (i === this.segments) {
                    ctx.lineTo(this.targetX, this.targetY);
                } else {
                    ctx.lineTo(nextX, nextY);
                }
            }

            ctx.stroke();
            ctx.restore();
        }
    }

    export class ExplosionEffect extends Effect {
        constructor(x, y, radius, duration, color = 'orange') {
            super('explosion', x, y, duration);
            this.radius = radius;
            this.color = color;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const currentRadius = this.radius * progress;
            const alpha = 1 - progress;

            let r, g, b;
            if (this.color.startsWith('rgba(')) {
                const matches = this.color.match(/\d+/g);
                if (matches && matches.length >= 3) {
                    [r, g, b] = matches.slice(0, 3).map(Number);
                } else {
                    r = 255; g = 165; b = 0;
                }
            } else {
                const colorMap = {
                    red: [255, 0, 0],
                    orange: [255, 165, 0],
                    purple: [128, 0, 128],
                    gray: [128, 128, 128],
                    darkred: [139, 0, 0],
                    gold: [255, 215, 0]
                };
                [r, g, b] = colorMap[this.color] || [255, 165, 0];
            }

            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
            ctx.beginPath();
            ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    export class RedHulkExplosionEffect extends ExplosionEffect {
        constructor(x, y, radius, duration, color = 'red') {
            super(x, y, radius, duration, color);
            this.type = 'redHulkExplosion';
        }

        draw(ctx) {
            const progress = this.getProgress();
            const currentRadius = this.radius * progress;
            const alpha = 1 - progress;

            // 🛡️ SEGURANÇA: O Canvas crasha se o raio for 0 ou se x/y forem inválidos
            if (!isFinite(this.x) || !isFinite(this.y) || !isFinite(currentRadius) || currentRadius <= 0) {
                return;
            }

            const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, currentRadius);
            grad.addColorStop(0, `rgba(255, 255, 0, ${alpha * 0.9})`);
            grad.addColorStop(0.5, `rgba(255, 100, 0, ${alpha * 0.7})`);
            grad.addColorStop(1, `rgba(255, 0, 0, ${alpha * 0.1})`);

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
            ctx.fill();

            for (let i = 0; i < 5; i++) {
                const particleRadius = 2 + Math.random() * 5;
                const angle = Math.random() * Math.PI * 2;
                const distance = Math.random() * currentRadius;
                const pX = this.x + Math.cos(angle) * distance;
                const pY = this.y + Math.sin(angle) * distance;
                ctx.fillStyle = `rgba(255, 255, 0, ${alpha * Math.random()})`;
                ctx.beginPath();
                ctx.arc(pX, pY, particleRadius, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    export class LaserEffect extends Effect {
        constructor(sourceX, sourceY, targetX, targetY, duration, color = 'red', width = 2, isUnibeam = false) {
            super('laser', sourceX, sourceY, duration);
            this.targetX = targetX;
            this.targetY = targetY;
            this.color = color;
            this.width = width;
            this.isUnibeam = isUnibeam;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            const currentWidth = this.width * (0.5 + progress * 0.5);

            let r, g, b;
            if (this.color.startsWith('rgba(')) {
                const matches = this.color.match(/\d+/g);
                if (matches && matches.length >= 3) {
                    [r, g, b] = matches.slice(0, 3).map(Number);
                } else {
                    r = 255; g = 0; b = 0;
                }
            } else {
                const colorMap = {
                    red: [255, 0, 0],
                    blue: [0, 0, 255],
                    cyan: [0, 255, 255],
                    orange: [255, 165, 0],
                    purple: [128, 0, 128],
                    gold: [255, 215, 0],
                    lime: [0, 255, 0],
                    brown: [139, 69, 19],
                    silver: [192, 192, 192],
                    fuchsia: [255, 0, 255]
                };
                [r, g, b] = colorMap[this.color] || [255, 0, 0];
            }

            ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
            ctx.lineWidth = currentWidth;
            ctx.lineCap = 'round';

            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(this.targetX, this.targetY);
            ctx.stroke();

            if (this.isUnibeam) {
                ctx.shadowColor = `rgba(${r}, ${g}, ${b}, ${alpha * 0.8})`;
                ctx.shadowBlur = 10 + progress * 10;
                ctx.stroke();
                ctx.shadowBlur = 0;
            }
        }
    }

    export class TextPopEffect extends Effect {
        constructor(x, y, text, color, duration) {
            super('textPop', x, y, duration);
            this.text = text;
            this.color = color;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            const yOffset = -5 - (progress * 20);

            ctx.font = 'bold 20px Arial';
            ctx.fillStyle = this.color;
            ctx.globalAlpha = alpha;
            ctx.textAlign = 'center';
            ctx.fillText(this.text, this.x, this.y + yOffset);
            ctx.globalAlpha = 1;
        }
    }

    export class BamfEffect extends Effect {
        constructor(x, y, color, duration) {
            super('bamf', x, y, duration);
            this.color = color;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            const size = 20 + progress * 30;
            
            let r, g, b;
            const colorMap = {
                blue: [0, 0, 255],
                purple: [128, 0, 128],
                black: [0, 0, 0]
            };
            [r, g, b] = colorMap[this.color] || [255, 165, 0];

            ctx.strokeStyle = `rgba(${r},${g},${b}, ${alpha})`;
            ctx.lineWidth = 3 * (1 - progress);
            ctx.save();
            ctx.translate(this.x, this.y);
            for (let j = 0; j < 6; j++) {
                ctx.beginPath();
                ctx.moveTo(0, 0);
                const angle = (Math.PI * 2 / 6) * j;
                ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

    export class SwordCutEffect extends Effect {
        constructor(x, y, targetX, targetY, color, duration) {
            super('swordCut', x, y, duration);
            this.angle = Math.atan2(targetY - y, targetX - x);
            this.color = color;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            const length = 30 + progress * 20;
            const width = 5 * (1 - progress);

            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.lineWidth = width;
            ctx.lineCap = 'round';

            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.angle);
            ctx.beginPath();
            ctx.moveTo(-length / 2, 0);
            ctx.lineTo(length / 2, 0);
            ctx.stroke();
            ctx.restore();
        }
    }

    export class StunEffect extends Effect {
        constructor(x, y, duration) {
            super('stun', x, y, duration);
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            const angle = (Date.now() / 100) % (Math.PI * 2);
            const radius = 20 + Math.sin(Date.now() / 50) * 5;
            const starSize = 8;

            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(angle);

            ctx.fillStyle = `rgba(255, 255, 0, ${alpha})`;
            for (let i = 0; i < 4; i++) {
                const starAngle = (Math.PI * 2 / 4) * i;
                const starX = Math.cos(starAngle) * radius;
                const starY = Math.sin(starAngle) * radius;
                ctx.beginPath();
                for (let j = 0; j < 5; j++) {
                    const outerRadius = starSize;
                    const innerRadius = starSize / 2;
                    const pAngle = (Math.PI / 5) * j;
                    ctx.lineTo(starX + Math.cos(pAngle * 2) * outerRadius, starY + Math.sin(pAngle * 2) * outerRadius);
                    ctx.lineTo(starX + Math.cos(pAngle * 2 + Math.PI / 5) * innerRadius, starY + Math.sin(pAngle * 2 + Math.PI / 5) * innerRadius);
                }
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        }
    }

    export class SlowEffect extends Effect {
        constructor(x, y, duration) {
            super('slow', x, y, duration);
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            ctx.strokeStyle = `rgba(100, 100, 255, ${alpha})`;
            ctx.lineWidth = 3 * (1 - progress);
            ctx.beginPath();
            ctx.arc(this.x, this.y, 15 + progress * 10, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    export class ConfuseEffect extends Effect {
        constructor(x, y, duration, color = 'pink') {
            super('confuse', x, y, duration);
            this.color = color;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            ctx.font = 'bold 24px Arial';
            ctx.fillStyle = this.color;
            ctx.globalAlpha = alpha;
            ctx.textAlign = 'center';
            ctx.fillText('?', this.x, this.y - 10 - progress * 20);
            ctx.globalAlpha = 1;
        }
    }

export class HexZoneVisualEffect extends Effect {
    constructor(x, y, radius, duration) {
        super('hexZoneVisual', x, y, duration);
        this.radius = radius;
        this.hexagons = [];
        this.spirals = [];
        this.energyBolts = [];
        
        // Hexágonos concêntricos
        for (let layer = 1; layer <= 4; layer++) {
            this.hexagons.push({
                radius: (this.radius / 4) * layer,
                rotation: 0,
                speed: 0.02 * (5 - layer),
                points: []
            });
        }
        
        // Espirais de energia
        for (let i = 0; i < 3; i++) {
            this.spirals.push({
                startAngle: (Math.PI * 2 / 3) * i,
                turns: 3,
                progress: 0,
                speed: 0.01
            });
        }
        
        // Raios de energia
        for (let i = 0; i < 12; i++) {
            this.energyBolts.push({
                angle: (Math.PI * 2 / 12) * i,
                length: 0,
                maxLength: this.radius * 0.7,
                speed: 2,
                active: Math.random() > 0.5
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        
        // Atualiza hexágonos
        this.hexagons.forEach(hex => {
            hex.rotation += hex.speed * (deltaTime / 1000);
        });
        
        // Atualiza espirais
        this.spirals.forEach(spiral => {
            spiral.progress += spiral.speed;
            if (spiral.progress > 1) spiral.progress = 0;
        });
        
        // Atualiza raios
        this.energyBolts.forEach(bolt => {
            if (bolt.active) {
                bolt.length += bolt.speed;
                if (bolt.length >= bolt.maxLength) {
                    bolt.active = false;
                    bolt.length = 0;
                }
            } else if (Math.random() < 0.02) {
                bolt.active = true;
            }
        });
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 0.7 - progress * 0.5;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // ===============================
        // CÍRCULO DE BASE CAÓTICO
        // ===============================
        const baseGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius);
        baseGradient.addColorStop(0, `rgba(150, 0, 150, ${alpha * 0.3})`);
        baseGradient.addColorStop(0.7, `rgba(200, 0, 200, ${alpha * 0.2})`);
        baseGradient.addColorStop(1, `rgba(255, 0, 255, 0)`);
        
        ctx.fillStyle = baseGradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // ===============================
        // HEXÁGONOS CONCÊNTRICOS
        // ===============================
        this.hexagons.forEach((hex, index) => {
            ctx.save();
            ctx.rotate(hex.rotation);
            
            const hexAlpha = alpha * (0.8 - index * 0.15);
            
            // Hexágono preenchido
            ctx.fillStyle = `rgba(200, 0, 200, ${hexAlpha * 0.2})`;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI * 2 / 6) * i;
                const px = Math.cos(angle) * hex.radius;
                const py = Math.sin(angle) * hex.radius;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            
            // Contorno do hexágono
            ctx.strokeStyle = `rgba(255, 0, 255, ${hexAlpha})`;
            ctx.lineWidth = 3;
            ctx.shadowColor = `rgba(255, 0, 255, ${hexAlpha * 0.8})`;
            ctx.shadowBlur = 10;
            ctx.stroke();
            
            // Pontos de energia nos vértices
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI * 2 / 6) * i;
                const px = Math.cos(angle) * hex.radius;
                const py = Math.sin(angle) * hex.radius;
                const pulse = Math.sin(Date.now() / 200 + i) * 0.3 + 0.7;
                
                ctx.fillStyle = `rgba(255, 100, 255, ${hexAlpha * pulse})`;
                ctx.beginPath();
                ctx.arc(px, py, 4, 0, Math.PI * 2);
                ctx.fill();
            }
            
            ctx.restore();
        });
        
        ctx.shadowBlur = 0;
        
        // ===============================
        // ESPIRAIS DE ENERGIA CAÓTICA
        // ===============================
        this.spirals.forEach(spiral => {
            ctx.strokeStyle = `rgba(255, 0, 255, ${alpha * 0.6})`;
            ctx.lineWidth = 2;
            ctx.shadowColor = 'rgba(255, 0, 255, 0.8)';
            ctx.shadowBlur = 8;
            
            ctx.beginPath();
            for (let t = 0; t <= spiral.progress; t += 0.01) {
                const angle = spiral.startAngle + t * Math.PI * 2 * spiral.turns;
                const dist = t * this.radius * 0.8;
                const px = Math.cos(angle) * dist;
                const py = Math.sin(angle) * dist;
                
                if (t === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.stroke();
        });
        
        ctx.shadowBlur = 0;
        
        // ===============================
        // RAIOS DE ENERGIA
        // ===============================
        this.energyBolts.forEach(bolt => {
            if (bolt.active && bolt.length > 0) {
                const endX = Math.cos(bolt.angle) * bolt.length;
                const endY = Math.sin(bolt.angle) * bolt.length;
                
                // Raio principal
                ctx.strokeStyle = `rgba(255, 200, 255, ${alpha})`;
                ctx.lineWidth = 3;
                ctx.shadowColor = 'rgba(255, 0, 255, 0.8)';
                ctx.shadowBlur = 15;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(endX, endY);
                ctx.stroke();
                
                // Brilho no final do raio
                const endGradient = ctx.createRadialGradient(endX, endY, 0, endX, endY, 8);
                endGradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
                endGradient.addColorStop(1, `rgba(255, 0, 255, 0)`);
                
                ctx.fillStyle = endGradient;
                ctx.beginPath();
                ctx.arc(endX, endY, 8, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        ctx.shadowBlur = 0;
        
        // ===============================
        // PARTÍCULAS CAÓTICAS
        // ===============================
        for (let i = 0; i < 20; i++) {
            const particleAngle = Math.random() * Math.PI * 2;
            const particleDist = Math.random() * this.radius * 0.9;
            const px = Math.cos(particleAngle) * particleDist;
            const py = Math.sin(particleAngle) * particleDist;
            const particleSize = 2 + Math.random() * 3;
            
            const particleGradient = ctx.createRadialGradient(px, py, 0, px, py, particleSize);
            particleGradient.addColorStop(0, `rgba(255, 100, 255, ${alpha * Math.random()})`);
            particleGradient.addColorStop(1, 'rgba(255, 0, 255, 0)');
            
            ctx.fillStyle = particleGradient;
            ctx.beginPath();
            ctx.arc(px, py, particleSize, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // ===============================
        // SÍMBOLO DE CAOS NO CENTRO
        // ===============================
        const symbolSize = 30 + Math.sin(Date.now() / 200) * 5;
        ctx.save();
        ctx.rotate(Date.now() / 500);
        
        ctx.strokeStyle = `rgba(255, 0, 255, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = 'rgba(255, 0, 255, 1)';
        ctx.shadowBlur = 20;
        
        // Símbolo de caos (8 raios)
        for (let i = 0; i < 8; i++) {
            const symbolAngle = (Math.PI * 2 / 8) * i;
            const length = (i % 2 === 0) ? symbolSize : symbolSize * 0.6;
            
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(symbolAngle) * length, Math.sin(symbolAngle) * length);
            ctx.stroke();
            
            // Círculo no final de cada raio
            const cx = Math.cos(symbolAngle) * length;
            const cy = Math.sin(symbolAngle) * length;
            ctx.beginPath();
            ctx.arc(cx, cy, 3, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 0, 255, ${alpha})`;
            ctx.fill();
        }
        
        ctx.restore();
        ctx.shadowBlur = 0;
        
        // ===============================
        // TEXTO
        // ===============================
        if (progress < 0.25) {
            ctx.fillStyle = `rgba(255, 0, 255, ${alpha * (1 - progress * 4)})`;
            ctx.font = 'bold 18px Arial';
            ctx.textAlign = 'center';
            ctx.shadowColor = 'rgba(255, 0, 255, 1)';
            ctx.shadowBlur = 15;
            ctx.fillText('MAGIA DO CAOS', 0, -this.radius - 30);
            ctx.shadowBlur = 0;
        }
        
        ctx.restore();
    }
}

    export class RuneVisualEffect extends Effect {
    constructor(x, y, radius, duration) {
        super('runeVisual', x, y, duration);
        this.radius = radius;
        this.particles = [];
        this.symbols = [];
        this.rings = [];
        
        // Carrega a imagem das runas
        this.runeImage = new Image();
        this.runeImage.src = './assets_img/pngwing.com (7).png';
        this.imageLoaded = false;
        this.runeImage.onload = () => {
            this.imageLoaded = true;
        };
        this.runeImage.onerror = () => {
            console.warn('Imagem das runas não carregou, usando fallback');
            this.imageLoaded = false;
        };
        
        // Partículas místicas
        for (let i = 0; i < 30; i++) {
            this.particles.push({
                angle: Math.random() * Math.PI * 2,
                distance: this.radius * 0.5 + Math.random() * this.radius * 0.5,
                speed: 0.01 + Math.random() * 0.02,
                size: 2 + Math.random() * 3,
                alpha: Math.random(),
                orbitSpeed: (Math.random() - 0.5) * 0.03
            });
        }
        
        // Símbolos rúnicos flutuantes
        const runeSymbols = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ'];
        for (let i = 0; i < 8; i++) {
            this.symbols.push({
                text: runeSymbols[i],
                angle: (Math.PI * 2 / 8) * i,
                distance: this.radius * 0.8,
                floatOffset: Math.random() * Math.PI * 2
            });
        }
        
        // Anéis concêntricos
        for (let i = 1; i <= 3; i++) {
            this.rings.push({
                radius: this.radius * (i / 3),
                speed: 0.02 * i,
                rotation: 0
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        
        // Atualiza partículas
        this.particles.forEach(p => {
            p.angle += p.orbitSpeed;
            p.distance += Math.sin(Date.now() / 500 + p.angle) * 0.5;
        });
        
        // Atualiza anéis
        this.rings.forEach(ring => {
            ring.rotation += ring.speed * (deltaTime / 1000);
        });
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 0.8 - progress * 0.6;
        const scale = 0.8 + Math.sin(Date.now() / 300) * 0.1;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // ===============================
        // IMAGEM DAS RUNAS NO FUNDO
        // ===============================
        if (this.imageLoaded && this.runeImage.complete) {
            ctx.save();
            ctx.globalAlpha = alpha * 0.4;
            
            // Rotação suave
            ctx.rotate(progress * Math.PI * 2);
            
            // Escala pulsante
            const imageScale = scale * 1.2;
            const imageSize = this.radius * 2.5;
            
            ctx.drawImage(
                this.runeImage,
                -imageSize / 2,
                -imageSize / 2,
                imageSize,
                imageSize
            );
            
            ctx.restore();
            
            // Segunda camada da imagem (rotação inversa)
            ctx.save();
            ctx.globalAlpha = alpha * 0.3;
            ctx.rotate(-progress * Math.PI * 2 * 0.7);
            
            const imageSize2 = this.radius * 2;
            ctx.drawImage(
                this.runeImage,
                -imageSize2 / 2,
                -imageSize2 / 2,
                imageSize2,
                imageSize2
            );
            
            ctx.restore();
        }
        
        // ===============================
        // ANÉIS CONCÊNTRICOS MÁGICOS
        // ===============================
        this.rings.forEach((ring, index) => {
            ctx.save();
            ctx.rotate(ring.rotation);
            
            const ringAlpha = alpha * (0.6 - index * 0.15);
            
            // Gradiente do anel
            const gradient = ctx.createRadialGradient(0, 0, ring.radius - 5, 0, 0, ring.radius + 5);
            gradient.addColorStop(0, `rgba(255, 0, 255, 0)`);
            gradient.addColorStop(0.5, `rgba(255, 0, 255, ${ringAlpha})`);
            gradient.addColorStop(1, `rgba(255, 0, 255, 0)`);
            
            ctx.strokeStyle = gradient;
            ctx.lineWidth = 3;
            ctx.shadowColor = `rgba(255, 0, 255, ${ringAlpha * 0.8})`;
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
            ctx.stroke();
            
            // Pontos de energia nos anéis
            for (let i = 0; i < 6; i++) {
                const pointAngle = (Math.PI * 2 / 6) * i;
                const px = Math.cos(pointAngle) * ring.radius;
                const py = Math.sin(pointAngle) * ring.radius;
                
                ctx.fillStyle = `rgba(255, 100, 255, ${ringAlpha})`;
                ctx.beginPath();
                ctx.arc(px, py, 3, 0, Math.PI * 2);
                ctx.fill();
            }
            
            ctx.restore();
        });
        
        ctx.shadowBlur = 0;
        
        // ===============================
        // SÍMBOLOS RÚNICOS FLUTUANTES
        // ===============================
        this.symbols.forEach((symbol, index) => {
            const floatY = Math.sin(Date.now() / 400 + symbol.floatOffset) * 5;
            const sx = Math.cos(symbol.angle) * symbol.distance;
            const sy = Math.sin(symbol.angle) * symbol.distance + floatY;
            
            const symbolAlpha = alpha * (0.7 + Math.sin(Date.now() / 300 + index) * 0.3);
            
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(progress * Math.PI * 2 + symbol.angle);
            
            ctx.fillStyle = `rgba(255, 0, 255, ${symbolAlpha})`;
            ctx.font = 'bold 24px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.shadowColor = `rgba(255, 0, 255, ${symbolAlpha})`;
            ctx.shadowBlur = 10;
            ctx.fillText(symbol.text, 0, 0);
            
            ctx.restore();
        });
        
        ctx.shadowBlur = 0;
        
        // ===============================
        // PARTÍCULAS MÍSTICAS
        // ===============================
        this.particles.forEach(p => {
            const px = Math.cos(p.angle) * p.distance;
            const py = Math.sin(p.angle) * p.distance;
            const particleAlpha = alpha * p.alpha;
            
            // Partícula com trilha
            const gradient = ctx.createRadialGradient(px, py, 0, px, py, p.size);
            gradient.addColorStop(0, `rgba(255, 100, 255, ${particleAlpha})`);
            gradient.addColorStop(1, `rgba(200, 0, 200, 0)`);
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(px, py, p.size, 0, Math.PI * 2);
            ctx.fill();
        });
        
        // ===============================
        // NÚCLEO CENTRAL PULSANTE
        // ===============================
        const coreSize = 20 + Math.sin(Date.now() / 200) * 5;
        const coreGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, coreSize);
        coreGradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        coreGradient.addColorStop(0.4, `rgba(255, 0, 255, ${alpha * 0.8})`);
        coreGradient.addColorStop(1, `rgba(200, 0, 200, 0)`);
        
        ctx.fillStyle = coreGradient;
        ctx.shadowColor = 'rgba(255, 0, 255, 0.8)';
        ctx.shadowBlur = 25;
        ctx.beginPath();
        ctx.arc(0, 0, coreSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // ===============================
        // ESTRELA MÁGICA NO CENTRO
        // ===============================
        ctx.save();
        ctx.rotate(Date.now() / 1000);
        ctx.strokeStyle = `rgba(255, 200, 255, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.shadowColor = 'rgba(255, 0, 255, 0.8)';
        ctx.shadowBlur = 10;
        
        for (let i = 0; i < 8; i++) {
            const starAngle = (Math.PI * 2 / 8) * i;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(starAngle) * 15, Math.sin(starAngle) * 15);
            ctx.stroke();
        }
        
        ctx.restore();
        ctx.shadowBlur = 0;
        
        // ===============================
        // TEXTO INFORMATIVO
        // ===============================
        if (progress < 0.3) {
            ctx.fillStyle = `rgba(255, 0, 255, ${alpha * (1 - progress * 3)})`;
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.shadowColor = 'rgba(255, 0, 255, 0.8)';
            ctx.shadowBlur = 10;
            ctx.fillText('RUNAS PROTETORAS', 0, -this.radius - 25);
            ctx.shadowBlur = 0;
        }
        
        ctx.restore();
    }
}

export class ReviveEffect extends Effect {
    constructor(x, y, duration) {
        super('revive', x, y, duration || 2500);
        this.runes = [];
        this.spirals = [];
        this.fragments = [];
        this._phase = 'ritual'; // ritual → flash → rise → shatter

        // Gera runas caóticas no chão
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 / 8) * i;
            this.runes.push({
                angle,
                dist: 45 + Math.random() * 15,
                rotSpeed: (Math.random() - 0.5) * 3,
                rot: Math.random() * Math.PI * 2,
                size: 8 + Math.random() * 6,
                phase: Math.random() * Math.PI * 2
            });
        }

        // Fragmentos pós-ressurreição
        for (let i = 0; i < 18; i++) {
            const angle = Math.random() * Math.PI * 2;
            this.fragments.push({
                angle,
                speed: 40 + Math.random() * 80,
                dist: 0,
                size: 3 + Math.random() * 5,
                alpha: 1,
                rot: Math.random() * Math.PI * 2
            });
        }
    }

    draw(ctx) {
        const progress = this.getProgress();
        const time = Date.now() / 1000;

        ctx.save();
        ctx.translate(this.x, this.y);

        // ===== FASE 1: RITUAL (0 → 0.5) =====
        if (progress < 0.5) {
            const p = progress / 0.5; // 0→1 dentro da fase

            // Círculo mágico no chão (aparece gradualmente)
            ctx.strokeStyle = `rgba(180, 0, 0, ${p * 0.7})`;
            ctx.lineWidth = 2;
            ctx.shadowColor = 'rgba(220, 0, 0, 0.8)';
            ctx.shadowBlur = 15;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.arc(0, 10, 50 * p, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Segundo círculo
            ctx.strokeStyle = `rgba(255, 40, 40, ${p * 0.4})`;
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 6]);
            ctx.beginPath();
            ctx.arc(0, 10, 35 * p, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.shadowBlur = 0;

            // Runas ao redor
            this.runes.forEach((rune, i) => {
                const rx = Math.cos(rune.angle + time * 0.4) * rune.dist * p;
                const ry = Math.sin(rune.angle + time * 0.4) * rune.dist * p * 0.5 + 10;

                ctx.save();
                ctx.translate(rx, ry);
                ctx.rotate(rune.rot + time * rune.rotSpeed);
                ctx.strokeStyle = `rgba(220, 30, 30, ${p * 0.85})`;
                ctx.fillStyle = `rgba(180, 0, 0, ${p * 0.3})`;
                ctx.lineWidth = 1.5;
                ctx.shadowColor = 'rgba(255, 0, 0, 0.7)';
                ctx.shadowBlur = 8;

                // Símbolo de runa (triângulo caótico)
                ctx.beginPath();
                ctx.moveTo(0, -rune.size);
                ctx.lineTo(rune.size * 0.87, rune.size * 0.5);
                ctx.lineTo(-rune.size * 0.87, rune.size * 0.5);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Cruz interna
                ctx.strokeStyle = `rgba(255, 80, 80, ${p * 0.6})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(-rune.size * 0.5, 0);
                ctx.lineTo(rune.size * 0.5, 0);
                ctx.moveTo(0, -rune.size * 0.5);
                ctx.lineTo(0, rune.size * 0.5);
                ctx.stroke();

                ctx.shadowBlur = 0;
                ctx.restore();
            });

            // Fios de energia espiral subindo
            for (let s = 0; s < 6; s++) {
                const spiralAngle = (Math.PI * 2 / 6) * s + time * 2.5;
                const spiralDist = 30 + Math.sin(time * 3 + s) * 10;
                const sx = Math.cos(spiralAngle) * spiralDist * p;
                const sy = Math.sin(spiralAngle) * spiralDist * p - p * 20;

                ctx.strokeStyle = `rgba(200, 0, 0, ${p * 0.6})`;
                ctx.lineWidth = 2;
                ctx.shadowColor = 'rgba(255, 0, 0, 0.5)';
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.quadraticCurveTo(
                    Math.cos(spiralAngle + 0.5) * spiralDist * 0.5 * p,
                    Math.sin(spiralAngle + 0.5) * spiralDist * 0.5 * p - p * 10,
                    sx, sy
                );
                ctx.stroke();
                ctx.shadowBlur = 0;
            }

            // Distorção do ar (ondas concêntricas)
            for (let w = 0; w < 3; w++) {
                const waveP = (p + w * 0.33) % 1;
                ctx.strokeStyle = `rgba(180, 0, 0, ${(1 - waveP) * 0.25})`;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(0, 0, waveP * 60, 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        // ===== FASE 2: FLASH ESCARLATE (0.5 → 0.65) =====
        else if (progress < 0.65) {
            const p = (progress - 0.5) / 0.15;
            const flashAlpha = Math.sin(p * Math.PI); // sobe e desce

            // Flash escarlate intenso
            const flashGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 80);
            flashGrad.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha * 0.9})`);
            flashGrad.addColorStop(0.3, `rgba(255, 50, 50, ${flashAlpha * 0.8})`);
            flashGrad.addColorStop(0.7, `rgba(180, 0, 0, ${flashAlpha * 0.5})`);
            flashGrad.addColorStop(1, `rgba(100, 0, 0, 0)`);
            ctx.fillStyle = flashGrad;
            ctx.beginPath();
            ctx.arc(0, 0, 80, 0, Math.PI * 2);
            ctx.fill();

            // Implosão de energia
            ctx.strokeStyle = `rgba(255, 100, 100, ${flashAlpha * 0.9})`;
            ctx.lineWidth = 3;
            ctx.shadowColor = 'rgba(255, 0, 0, 1)';
            ctx.shadowBlur = 25;
            ctx.beginPath();
            ctx.arc(0, 0, (1 - p) * 55, 0, Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;
        }

        // ===== FASE 3: RESSURREIÇÃO (0.65 → 0.85) =====
        else if (progress < 0.85) {
            const p = (progress - 0.65) / 0.20;

            // Aura escarlate envolvendo o corpo
            const auraGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, 40 + p * 10);
            auraGrad.addColorStop(0, `rgba(255, 80, 80, ${(1 - p) * 0.4})`);
            auraGrad.addColorStop(0.5, `rgba(180, 0, 0, ${(1 - p) * 0.3})`);
            auraGrad.addColorStop(1, `rgba(100, 0, 0, 0)`);
            ctx.fillStyle = auraGrad;
            ctx.beginPath();
            ctx.arc(0, 0, 40 + p * 10, 0, Math.PI * 2);
            ctx.fill();

            // Pulso de magia se expandindo
            ctx.strokeStyle = `rgba(220, 40, 40, ${(1 - p) * 0.7})`;
            ctx.lineWidth = 2.5;
            ctx.shadowColor = 'rgba(255, 0, 0, 0.8)';
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(0, 0, p * 70, 0, Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Partículas vermelhas flutuando ao redor
            for (let i = 0; i < 12; i++) {
                const pAngle = (Math.PI * 2 / 12) * i + time * 1.5;
                const pDist = 25 + Math.sin(time * 3 + i) * 10;
                const px = Math.cos(pAngle) * pDist;
                const py = Math.sin(pAngle) * pDist - p * 15;

                ctx.fillStyle = `rgba(220, 30, 30, ${(1 - p) * 0.85})`;
                ctx.shadowColor = 'rgba(255, 0, 0, 0.6)';
                ctx.shadowBlur = 8;
                ctx.beginPath();
                ctx.arc(px, py, 4 - p * 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
            }

            // Texto
            ctx.fillStyle = `rgba(255, 100, 100, ${(1 - p) * 0.95})`;
            ctx.font = `bold ${14 + p * 4}px Arial`;
            ctx.textAlign = 'center';
            ctx.shadowColor = 'rgba(200, 0, 0, 0.9)';
            ctx.shadowBlur = 12;
            ctx.fillText('✦ REVIVIDA ✦', 0, -55);
            ctx.shadowBlur = 0;
        }

        // ===== FASE 4: FRAGMENTOS SE DISSIPANDO (0.85 → 1.0) =====
        else {
            const p = (progress - 0.85) / 0.15;

            this.fragments.forEach((frag, i) => {
                frag.dist += frag.speed * 0.016;
                frag.alpha = Math.max(0, 1 - p * 1.2);

                const fx = Math.cos(frag.angle) * frag.dist;
                const fy = Math.sin(frag.angle) * frag.dist - p * 20;

                ctx.save();
                ctx.translate(fx, fy);
                ctx.rotate(frag.rot + p * 3);

                ctx.fillStyle = `rgba(200, 30, 30, ${frag.alpha})`;
                ctx.shadowColor = 'rgba(255, 0, 0, 0.5)';
                ctx.shadowBlur = 6;

                // Fragmento de runa (losango)
                ctx.beginPath();
                ctx.moveTo(0, -frag.size);
                ctx.lineTo(frag.size * 0.5, 0);
                ctx.lineTo(0, frag.size);
                ctx.lineTo(-frag.size * 0.5, 0);
                ctx.closePath();
                ctx.fill();
                ctx.shadowBlur = 0;
                ctx.restore();
            });
        }

        ctx.restore();
    }
}

    export class DefensiveStanceEffect extends Effect {
        constructor(x, y, duration, radius) {
            super('defensiveStanceVisual', x, y, duration);
            this.radius = radius;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 0.3 + Math.sin(Date.now() / 150) * 0.1;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(0, 0, 255, ${alpha})`;
            ctx.fill();
            ctx.strokeStyle = `rgba(0, 0, 255, ${alpha + 0.2})`;
            ctx.lineWidth = 3;
            ctx.stroke();
        }
    }

export class EmmaDiamondImpactEffect extends Effect {
    constructor(x, y, radius, duration) {
        super('emmaDiamondImpact', x, y, duration);
        this.radius = radius;
        this.shards = [];
        this.waves = [];
        this.particles = [];
        
        // Estilhaços de diamante
        for (let i = 0; i < 12; i++) {
            const angle = (Math.PI * 2 / 12) * i;
            this.shards.push({
                angle: angle,
                distance: 0,
                maxDistance: radius * 1.2,
                speed: 200,
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 4,
                size: 10 + Math.random() * 8
            });
        }
        
        // Ondas de impacto
        for (let i = 0; i < 4; i++) {
            this.waves.push({
                radius: 0,
                maxRadius: radius * 1.5,
                speed: 300,
                delay: i * 100,
                alpha: 1
            });
        }
        
        // Partículas cristalinas
        for (let i = 0; i < 40; i++) {
            const angle = Math.random() * Math.PI * 2;
            this.particles.push({
                x: 0,
                y: 0,
                vx: Math.cos(angle) * (100 + Math.random() * 200),
                vy: Math.sin(angle) * (100 + Math.random() * 200) - 50,
                size: 2 + Math.random() * 4,
                life: 0,
                maxLife: 1 + Math.random()
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        const dt = deltaTime / 1000;
        
        // Atualiza estilhaços
        this.shards.forEach(shard => {
            if (shard.distance < shard.maxDistance) {
                shard.distance += shard.speed * dt;
                shard.rotation += shard.rotationSpeed * dt;
            }
        });
        
        // Atualiza ondas
        const elapsed = Date.now() - this.startTime;
        this.waves.forEach(wave => {
            if (elapsed >= wave.delay && wave.radius < wave.maxRadius) {
                wave.radius += wave.speed * dt;
                wave.alpha = 1 - (wave.radius / wave.maxRadius);
            }
        });
        
        // Atualiza partículas
        this.particles.forEach(p => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 200 * dt; // Gravidade
            p.life += dt;
        });
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 1 - progress;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // ===============================
        // FLASH CENTRAL
        // ===============================
        if (progress < 0.2) {
            const flashSize = 40 * (1 - progress * 5);
            const flashGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, flashSize);
            flashGradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
            flashGradient.addColorStop(0.5, 'rgba(200, 230, 255, 0.8)');
            flashGradient.addColorStop(1, 'rgba(150, 200, 255, 0)');
            
            ctx.fillStyle = flashGradient;
            ctx.shadowColor = 'rgba(200, 230, 255, 1)';
            ctx.shadowBlur = 30;
            ctx.beginPath();
            ctx.arc(0, 0, flashSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }
        
        // ===============================
        // ONDAS DE IMPACTO
        // ===============================
        this.waves.forEach(wave => {
            if (wave.radius > 0) {
                const waveAlpha = alpha * wave.alpha;
                
                // Onda preenchida
                const waveGradient = ctx.createRadialGradient(0, 0, wave.radius * 0.8, 0, 0, wave.radius);
                waveGradient.addColorStop(0, `rgba(200, 230, 255, 0)`);
                waveGradient.addColorStop(0.5, `rgba(200, 230, 255, ${waveAlpha * 0.3})`);
                waveGradient.addColorStop(1, `rgba(150, 200, 255, 0)`);
                
                ctx.fillStyle = waveGradient;
                ctx.beginPath();
                ctx.arc(0, 0, wave.radius, 0, Math.PI * 2);
                ctx.fill();
                
                // Contorno da onda
                ctx.strokeStyle = `rgba(220, 240, 255, ${waveAlpha})`;
                ctx.lineWidth = 3;
                ctx.shadowColor = `rgba(200, 230, 255, ${waveAlpha * 0.8})`;
                ctx.shadowBlur = 15;
                ctx.beginPath();
                ctx.arc(0, 0, wave.radius, 0, Math.PI * 2);
                ctx.stroke();
            }
        });
        
        ctx.shadowBlur = 0;
        
        // ===============================
        // ESTILHAÇOS DE DIAMANTE
        // ===============================
        this.shards.forEach(shard => {
            if (shard.distance > 0) {
                const sx = Math.cos(shard.angle) * shard.distance;
                const sy = Math.sin(shard.angle) * shard.distance;
                
                ctx.save();
                ctx.translate(sx, sy);
                ctx.rotate(shard.rotation);
                
                const shardAlpha = alpha * (1 - shard.distance / shard.maxDistance);
                
                // Diamante (losango)
                ctx.fillStyle = `rgba(200, 230, 255, ${shardAlpha * 0.8})`;
                ctx.strokeStyle = `rgba(255, 255, 255, ${shardAlpha})`;
                ctx.lineWidth = 2;
                ctx.shadowColor = `rgba(200, 230, 255, ${shardAlpha})`;
                ctx.shadowBlur = 10;
                
                ctx.beginPath();
                ctx.moveTo(0, -shard.size);
                ctx.lineTo(shard.size * 0.6, 0);
                ctx.lineTo(0, shard.size);
                ctx.lineTo(-shard.size * 0.6, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                
                // Brilho interno
                ctx.fillStyle = `rgba(255, 255, 255, ${shardAlpha * 0.6})`;
                ctx.beginPath();
                ctx.moveTo(0, -shard.size * 0.5);
                ctx.lineTo(shard.size * 0.3, 0);
                ctx.lineTo(0, shard.size * 0.5);
                ctx.lineTo(-shard.size * 0.3, 0);
                ctx.closePath();
                ctx.fill();
                
                ctx.restore();
            }
        });
        
        ctx.shadowBlur = 0;
        
        // ===============================
        // PARTÍCULAS CRISTALINAS
        // ===============================
        this.particles.forEach(p => {
            if (p.life < p.maxLife) {
                const particleAlpha = alpha * (1 - p.life / p.maxLife);
                
                const particleGradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
                particleGradient.addColorStop(0, `rgba(220, 240, 255, ${particleAlpha})`);
                particleGradient.addColorStop(1, `rgba(200, 230, 255, 0)`);
                
                ctx.fillStyle = particleGradient;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        // ===============================
        // RAIOS DE LUZ
        // ===============================
        if (progress < 0.5) {
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.6})`;
            ctx.lineWidth = 2;
            ctx.shadowColor = 'rgba(200, 230, 255, 0.8)';
            ctx.shadowBlur = 10;
            
            for (let i = 0; i < 12; i++) {
                const rayAngle = (Math.PI * 2 / 12) * i;
                const rayLength = this.radius * 1.3 * (progress * 2);
                
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(rayAngle) * rayLength, Math.sin(rayAngle) * rayLength);
                ctx.stroke();
            }
        }
        
        ctx.restore();
    }
}

export class EmmaPsychicPulseEffect extends Effect {
    constructor(sourceX, sourceY, targetX, targetY, duration) {
        super('emmaPsychicPulse', sourceX, sourceY, duration);
        this.targetX = targetX;
        this.targetY = targetY;
        this.waves = [];
        
        for (let i = 0; i < 3; i++) {
            this.waves.push({
                progress: i * 0.3,
                speed: 2
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        const dt = deltaTime / 1000;
        
        this.waves.forEach(wave => {
            wave.progress += wave.speed * dt;
        });
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 1 - progress;
        
        ctx.save();
        
        this.waves.forEach((wave, index) => {
            if (wave.progress <= 1) {
                const currentX = this.x + (this.targetX - this.x) * wave.progress;
                const currentY = this.y + (this.targetY - this.y) * wave.progress;
                const waveAlpha = alpha * (1 - wave.progress);
                
                // Onda psíquica
                const gradient = ctx.createRadialGradient(currentX, currentY, 0, currentX, currentY, 20);
                gradient.addColorStop(0, `rgba(255, 105, 180, ${waveAlpha * 0.8})`);
                gradient.addColorStop(1, `rgba(200, 0, 150, 0)`);
                
                ctx.fillStyle = gradient;
                ctx.shadowColor = 'rgba(255, 105, 180, 0.8)';
                ctx.shadowBlur = 20;
                ctx.beginPath();
                ctx.arc(currentX, currentY, 20, 0, Math.PI * 2);
                ctx.fill();
                
                // Símbolo Psi
                ctx.fillStyle = `rgba(255, 150, 200, ${waveAlpha})`;
                ctx.font = 'bold 24px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('Ψ', currentX, currentY);
            }
        });
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

export class PsychicChainEffect extends Effect {
    constructor(sourceX, sourceY, targetX, targetY, duration) {
        super('psychicChain', sourceX, sourceY, duration);
        this.targetX = targetX;
        this.targetY = targetY;
        this.segments = 8;
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 0.7 - progress * 0.5;
        
        ctx.save();
        
        // Linha principal
        ctx.strokeStyle = `rgba(255, 105, 180, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = 'rgba(255, 105, 180, 0.8)';
        ctx.shadowBlur = 10;
        
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        
        // Linha ondulada
        for (let i = 0; i <= this.segments; i++) {
            const t = i / this.segments;
            const x = this.x + (this.targetX - this.x) * t;
            const y = this.y + (this.targetY - this.y) * t;
            const wave = Math.sin(t * Math.PI * 4 + Date.now() / 200) * 10;
            
            const angle = Math.atan2(this.targetY - this.y, this.targetX - this.x);
            const perpX = x + Math.cos(angle + Math.PI / 2) * wave;
            const perpY = y + Math.sin(angle + Math.PI / 2) * wave;
            
            ctx.lineTo(perpX, perpY);
        }
        
        ctx.stroke();
        
        // Partículas ao longo da corrente
        for (let i = 0; i < 5; i++) {
            const t = (i / 5 + progress) % 1;
            const px = this.x + (this.targetX - this.x) * t;
            const py = this.y + (this.targetY - this.y) * t;
            
            const particleGradient = ctx.createRadialGradient(px, py, 0, px, py, 5);
            particleGradient.addColorStop(0, `rgba(255, 150, 200, ${alpha})`);
            particleGradient.addColorStop(1, 'rgba(255, 105, 180, 0)');
            
            ctx.fillStyle = particleGradient;
            ctx.beginPath();
            ctx.arc(px, py, 5, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

    export class EmmaWaveEffect extends Effect {
        constructor(x, y, radius, duration, mode = 'psychic') {
            super('emmaWave', x, y, duration);
            this.radius = radius;
            this.mode = mode;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            const currentRadius = this.radius * progress;
            
            const color = this.mode === 'diamond' ? 'rgba(200, 230, 255' : 'rgba(200, 200, 255';
            ctx.strokeStyle = `${color}, ${alpha * 0.8})`;
            ctx.lineWidth = 4 + (1 - progress) * 4;
            ctx.beginPath();
            ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    
export class EmmaFormChangeEffect extends Effect {
    constructor(x, y, duration, toDiamond) {
        super('emmaFormChange', x, y, duration);
        this.toDiamond = toDiamond;
        this.particles = [];
        
        // Cria partículas
        for (let i = 0; i < 40; i++) {
            const angle = (Math.PI * 2 / 40) * i;
            this.particles.push({
                angle: angle,
                distance: 0,
                targetDistance: 50 + Math.random() * 30,
                speed: 2 + Math.random() * 2,
                size: 3 + Math.random() * 4,
                alpha: 1
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        
        this.particles.forEach(p => {
            if (p.distance < p.targetDistance) {
                p.distance += p.speed;
            }
            p.alpha = 1 - (p.distance / p.targetDistance);
        });
    }

    draw(ctx) {
        const progress = this.getProgress();
        
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // Cor baseada no modo
        const color = this.toDiamond ? 
            { r: 200, g: 230, b: 255, name: 'DIAMANTE' } : 
            { r: 255, g: 105, b: 180, name: 'PSÍQUICO' };
        
        // Onda expansiva
        const waveRadius = 80 * progress;
        const waveAlpha = (1 - progress) * 0.7;
        
        ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${waveAlpha})`;
        ctx.lineWidth = 5 * (1 - progress);
        ctx.shadowColor = `rgba(${color.r}, ${color.g}, ${color.b}, 0.8)`;
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(0, 0, waveRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        
        // Partículas explodindo
        this.particles.forEach(p => {
            const px = Math.cos(p.angle) * p.distance;
            const py = Math.sin(p.angle) * p.distance;
            
            const gradient = ctx.createRadialGradient(px, py, 0, px, py, p.size);
            gradient.addColorStop(0, `rgba(${color.r}, ${color.g}, ${color.b}, ${p.alpha})`);
            gradient.addColorStop(1, `rgba(${color.r}, ${color.g}, ${color.b}, 0)`);
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(px, py, p.size, 0, Math.PI * 2);
            ctx.fill();
            
            // Se é diamante, desenha cristais
            if (this.toDiamond) {
                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(p.angle);
                ctx.strokeStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${p.alpha * 0.7})`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, -p.size);
                ctx.lineTo(p.size * 0.866, p.size * 0.5);
                ctx.lineTo(-p.size * 0.866, p.size * 0.5);
                ctx.closePath();
                ctx.stroke();
                ctx.restore();
            }
        });
        
        // Texto
        if (progress < 0.5) {
            ctx.fillStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${(1 - progress * 2)})`;
            ctx.font = 'bold 20px Arial';
            ctx.textAlign = 'center';
            ctx.shadowColor = `rgba(${color.r}, ${color.g}, ${color.b}, 0.8)`;
            ctx.shadowBlur = 10;
            ctx.fillText(color.name, 0, -60);
            ctx.shadowBlur = 0;
        }
        
        ctx.restore();
    }
}

export class EmmaMentalBlastEffect extends Effect {
    constructor(x, y, targetX, targetY, angle, range, duration) {
        super('emmaMentalBlast', x, y, duration);
        this.targetX = targetX;
        this.targetY = targetY;
        this.angle = angle;
        this.range = range;
        this.coneAngle = Math.PI / 3; // 60 graus
        this.waves = [];
        
        // Cria ondas psíquicas
        for (let i = 0; i < 5; i++) {
            this.waves.push({
                distance: i * 20,
                speed: 400,
                alpha: 1 - (i * 0.15)
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        
        this.waves.forEach(w => {
            w.distance += w.speed * (deltaTime / 1000);
        });
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 1 - progress;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        
        // Desenha cone psíquico
        this.waves.forEach(w => {
            const waveAlpha = alpha * w.alpha;
            const waveRadius = Math.min(w.distance, this.range);
            
            // Gradiente radial roxo
            const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, waveRadius);
            gradient.addColorStop(0, `rgba(200, 0, 255, ${waveAlpha * 0.6})`);
            gradient.addColorStop(0.5, `rgba(150, 0, 200, ${waveAlpha * 0.4})`);
            gradient.addColorStop(1, `rgba(100, 0, 150, 0)`);
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, waveRadius, -this.coneAngle / 2, this.coneAngle / 2);
            ctx.closePath();
            ctx.fill();
            
            // Contornos do cone
            ctx.strokeStyle = `rgba(200, 0, 255, ${waveAlpha})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(-this.coneAngle / 2) * waveRadius, Math.sin(-this.coneAngle / 2) * waveRadius);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(this.coneAngle / 2) * waveRadius, Math.sin(this.coneAngle / 2) * waveRadius);
            ctx.stroke();
        });
        
        // Símbolos psíquicos
        const symbolCount = 8;
        for (let i = 0; i < symbolCount; i++) {
            const symbolAngle = ((this.coneAngle / symbolCount) * i) - (this.coneAngle / 2);
            const symbolDist = this.range * (0.5 + (progress * 0.5));
            const sx = Math.cos(symbolAngle) * symbolDist;
            const sy = Math.sin(symbolAngle) * symbolDist;
            
            ctx.save();
            ctx.translate(sx, sy);
            ctx.globalAlpha = alpha * (1 - progress);
            ctx.fillStyle = 'rgba(200, 0, 255, 1)';
            ctx.font = `${16 + Math.sin(Date.now() / 100 + i) * 4}px Arial`;
            ctx.textAlign = 'center';
            ctx.fillText('Ψ', 0, 0); // Símbolo Psi
            ctx.restore();
        }
        
        ctx.restore();
    }
}

    export class PsiEffect extends Effect {
        constructor(x, y, targetX, targetY, duration) {
            super('psi', x, y, duration);
            this.targetX = targetX;
            this.targetY = targetY;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            const progressoPsi = Math.sin(progress * Math.PI);
            ctx.beginPath();
            ctx.arc(this.targetX, this.targetY - 10, 10 * progressoPsi, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 105, 180, ${alpha * 0.7})`;
            ctx.lineWidth = 2 + progressoPsi * 2;
            ctx.stroke();
        }
    }

    export class LevelUpEffect extends Effect {
        constructor(x, y, level) {
            super('levelUp', x, y, 1500);
            this.level = level;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            ctx.fillStyle = `rgba(255, 255, 0, ${alpha * 0.5})`;
            ctx.font = `bold ${16 + 10 * progress}px Arial`;
            ctx.textAlign = 'center';
            ctx.fillText(`Nível ${this.level}!`, this.x, this.y - 30 - 10 * progress);
            ctx.textAlign = 'start';
        }
    }

    export class AuraFireParticleEffect extends Effect {
        constructor(x, y, radius, color, duration) {
            super('auraFireParticle', x, y, duration);
            this.radius = radius;
            this.color = color;
            this.particles = [];
            
            for (let i = 0; i < 15; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 20 + Math.random() * 30;
                this.particles.push({
                    x: 0,
                    y: 0,
                    dx: Math.cos(angle) * speed,
                    dy: Math.sin(angle) * speed,
                    size: 3 + Math.random() * 5,
                    life: 0
                });
            }
        }

        update(deltaTime) {
            super.update(deltaTime);
            const dt = deltaTime / 1000;
            this.particles.forEach(p => {
                p.x += p.dx * dt;
                p.y += p.dy * dt;
                p.life += deltaTime / this.duration;
            });
        }

        draw(ctx) {
            const progress = this.getProgress();
            
            let r, g, b;
            const colorMap = {
                red: [255, 100, 0],
                orange: [255, 165, 0],
                gold: [255, 215, 0]
            };
            [r, g, b] = colorMap[this.color] || [255, 100, 0];

            ctx.save();
            ctx.translate(this.x, this.y);
            
            this.particles.forEach(p => {
                const alpha = 1 - p.life;
                if (alpha > 0) {
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size * (1 - p.life), 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
                    ctx.fill();
                }
            });
            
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

export class USAgentShockwaveEffect extends Effect {
    constructor(x, y, radius, duration) {
        super('usagentShockwave', x, y, duration);
        this.radius = radius;
        this.maxRadius = radius;
        this.color = 'rgba(255, 0, 0, 1)'; // Vermelho para representar a energia de impacto
    }

    draw(ctx) {
        if (this.isComplete) return;

        const progress = this.getProgress();
        const currentRadius = this.maxRadius * progress;
        const alpha = 1 - progress; // Fade out

        // Desenha o círculo de choque
        ctx.strokeStyle = `rgba(255, 0, 0, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Desenha faíscas ou linhas de energia
        const numLines = 10;
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        for (let i = 0; i < numLines; i++) {
            const angle = (Math.PI * 2 / numLines) * i + progress * Math.PI;
            const startX = this.x + Math.cos(angle) * (currentRadius * 0.5);
            const startY = this.y + Math.sin(angle) * (currentRadius * 0.5);
            const endX = this.x + Math.cos(angle) * currentRadius;
            const endY = this.y + Math.sin(angle) * currentRadius;

            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(endX, endY);
            ctx.stroke();
        }
    }
}

    export class USAgentCombatCallEffect extends Effect {
        constructor(x, y, duration, color = 'blue') {
            super('usagentCombatCall', x, y, duration);
            this.radius = 50;
            this.color = color;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 0.5 - progress * 0.3;
            const currentRadius = this.radius * (0.8 + progress * 0.2);
            const pulse = Math.sin(Date.now() / 100) * 5;

            ctx.beginPath();
            ctx.arc(this.x, this.y, currentRadius + pulse, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 215, 0, ${alpha})`;
            ctx.lineWidth = 3 + (pulse / 2);
            ctx.shadowColor = `rgba(255, 215, 0, ${alpha * 0.8})`;
            ctx.shadowBlur = 15;
            ctx.stroke();
            ctx.shadowBlur = 0;
        }
    }

    export class NanobotCloudEffect extends Effect {
        constructor(x, y, duration, radius = 50) {
            super('nanobotCloud', x, y, duration);
            this.radius = radius;
            this.particles = [];
            for (let i = 0; i < 50; i++) {
                this.particles.push({
                    x: (Math.random() - 0.5) * this.radius * 2,
                    y: (Math.random() - 0.5) * this.radius * 2,
                    size: 2 + Math.random() * 3,
                    speedX: (Math.random() - 0.5) * 5,
                    speedY: (Math.random() - 0.5) * 5,
                    lifetime: 500 + Math.random() * 1000,
                    spawnTime: Date.now()
                });
            }
        }

        update(deltaTime) {
            super.update(deltaTime);
            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.x += p.speedX * (deltaTime / 1000);
                p.y += p.speedY * (deltaTime / 1000);
                if (Date.now() - p.spawnTime > p.lifetime) {
                    p.x = (Math.random() - 0.5) * this.radius * 2;
                    p.y = (Math.random() - 0.5) * this.radius * 2;
                    p.size = 2 + Math.random() * 3;
                    p.speedX = (Math.random() - 0.5) * 5;
                    p.speedY = (Math.random() - 0.5) * 5;
                    p.lifetime = 500 + Math.random() * 1000;
                    p.spawnTime = Date.now();
                }
            }
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 0.5 - progress * 0.4;

            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.fillStyle = `rgba(100, 100, 100, ${alpha})`;
            for (const p of this.particles) {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    export class NanobotParticleEffect extends Effect {
        constructor(x, y, color, duration) {
            super('nanobotParticle', x, y, duration);
            this.color = color;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            ctx.beginPath();
            ctx.arc(this.x, this.y, 3 * (1 - progress), 0, Math.PI * 2);
            ctx.fillStyle = `rgba(180, 180, 180, ${alpha * 0.8})`;
            ctx.fill();
        }
    }

    export class SatelliteStrikeEffect extends Effect {
        constructor(x, y, radius, damage, owner, hackChance, hackDuration, gameManagerInstance) {
            super('satelliteStrike', x, y, 1000);
            this.radius = radius;
            this.damage = damage;
            this.owner = owner;
            this.hackChance = hackChance;
            this.hackDuration = hackDuration;
            this.hasDealtDamage = false;
            this.gameManager = gameManagerInstance;
        }

        update(deltaTime) {
            super.update(deltaTime);
            if (!this.hasDealtDamage && this.getProgress() >= 0.5) {
                this.hasDealtDamage = true;
                const enemies = this.gameManager.enemies;
                for (const enemy of enemies) {
                    const dist = Math.hypot(this.x - enemy.getCenterX(), this.y - enemy.getCenterY());
                    if (dist <= this.radius) {
                        enemy.takeDamage(this.damage, this.owner);
                        if (Math.random() < this.hackChance) {
                            enemy.applyHack(this.hackDuration);
                            this.gameManager.effects.push(new TextPopEffect(enemy.getCenterX(), enemy.getCenterY() - 50, 'Hack!', 'cyan', 1000));
                        }
                    }
                }
            }
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            const currentRadius = this.radius * progress * 1.2;

            if (progress < 0.5) {
                ctx.strokeStyle = `rgba(0, 255, 255, ${1 - progress * 2})`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(this.x - 50, this.y);
                ctx.lineTo(this.x + 50, this.y);
                ctx.moveTo(this.x, this.y - 50);
                ctx.lineTo(this.x, this.y + 50);
                ctx.stroke();
            }

            ctx.beginPath();
            ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(0, 255, 255, ${alpha * 0.5})`;
            ctx.shadowColor = `rgba(0, 255, 255, ${alpha * 0.8})`;
            ctx.shadowBlur = 20 * alpha;
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }

    export class UltronCoreEffect extends Effect {
        constructor(x, y, duration) {
            super('ultronCore', x, y, duration);
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            const pulse = Math.sin(Date.now() / 50) * 5;
            const radius = 20 + pulse + progress * 20;

            ctx.save();
            ctx.translate(this.x, this.y);

            ctx.beginPath();
            ctx.arc(0, 0, radius * 0.6, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(128, 0, 128, ${alpha * 0.7})`;
            ctx.shadowColor = `rgba(128, 0, 128, ${alpha})`;
            ctx.shadowBlur = 25 * alpha;
            ctx.fill();
            ctx.shadowBlur = 0;

            ctx.strokeStyle = `rgba(150, 0, 150, ${alpha * 0.9})`;
            ctx.lineWidth = 5 * (1 - progress);
            ctx.rotate(progress * Math.PI * 4);
            for (let i = 0; i < 4; i++) {
                ctx.beginPath();
                ctx.moveTo(0, 0);
                const angle = (Math.PI * 2 / 4) * i;
                ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
                ctx.stroke();
            }
            ctx.restore();
        }
    }

export class UltronReconstructionEffect extends Effect {
    constructor(x, y, duration, champion) {
        super('ultronReconstruction', x, y, duration);
        this.champion = champion;
        this.particles = [];
        this.hexagons = [];
        
        // Cria partículas orbitando
        for (let i = 0; i < 30; i++) {
            this.particles.push({
                angle: (Math.PI * 2 / 30) * i,
                distance: 40 + Math.random() * 30,
                speed: 0.02 + Math.random() * 0.02,
                size: 2 + Math.random() * 3,
                alpha: Math.random()
            });
        }
        
        // Cria hexágonos de energia
        for (let i = 0; i < 6; i++) {
            this.hexagons.push({
                angle: (Math.PI * 2 / 6) * i,
                distance: 60,
                size: 10,
                pulsePhase: Math.random() * Math.PI * 2
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        
        // Atualiza partículas
        this.particles.forEach(p => {
            p.angle += p.speed;
        });
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 0.7 - progress * 0.4;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // Núcleo central pulsante
        const coreSize = 15 + Math.sin(Date.now() / 100) * 5;
        const coreGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, coreSize);
        coreGradient.addColorStop(0, `rgba(200, 0, 200, ${alpha})`);
        coreGradient.addColorStop(0.5, `rgba(150, 0, 150, ${alpha * 0.7})`);
        coreGradient.addColorStop(1, `rgba(100, 0, 100, ${alpha * 0.3})`);
        
        ctx.fillStyle = coreGradient;
        ctx.beginPath();
        ctx.arc(0, 0, coreSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Anéis de energia
        for (let r = 1; r <= 3; r++) {
            const radius = 30 * r + Math.sin(Date.now() / 200 + r) * 10;
            ctx.strokeStyle = `rgba(200, 0, 200, ${alpha * 0.4 / r})`;
            ctx.lineWidth = 3 / r;
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // Hexágonos de energia
        this.hexagons.forEach(hex => {
            const hexX = Math.cos(hex.angle + progress * Math.PI * 2) * hex.distance;
            const hexY = Math.sin(hex.angle + progress * Math.PI * 2) * hex.distance;
            const pulse = Math.sin(Date.now() / 150 + hex.pulsePhase) * 0.3 + 0.7;
            
            ctx.save();
            ctx.translate(hexX, hexY);
            ctx.rotate(progress * Math.PI * 4);
            
            ctx.strokeStyle = `rgba(200, 0, 200, ${alpha * pulse})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const hexAngle = (Math.PI * 2 / 6) * i;
                const px = Math.cos(hexAngle) * hex.size;
                const py = Math.sin(hexAngle) * hex.size;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
            
            ctx.restore();
        });
        
        // Partículas orbitando
        this.particles.forEach(p => {
            const px = Math.cos(p.angle) * p.distance * (1 - progress * 0.3);
            const py = Math.sin(p.angle) * p.distance * (1 - progress * 0.3);
            const particleAlpha = alpha * p.alpha;
            
            ctx.fillStyle = `rgba(150, 0, 200, ${particleAlpha})`;
            ctx.beginPath();
            ctx.arc(px, py, p.size, 0, Math.PI * 2);
            ctx.fill();
            
            // Rastro
            ctx.strokeStyle = `rgba(200, 0, 255, ${particleAlpha * 0.5})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px, py);
            const trailX = Math.cos(p.angle - 0.3) * p.distance * (1 - progress * 0.3);
            const trailY = Math.sin(p.angle - 0.3) * p.distance * (1 - progress * 0.3);
            ctx.lineTo(trailX, trailY);
            ctx.stroke();
        });
        
        // Texto de progresso
        if (progress < 0.9) {
            const percentage = Math.floor((1 - progress) * 100);
            ctx.fillStyle = `rgba(200, 0, 255, ${alpha})`;
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(`${percentage}%`, 0, 60);
            ctx.font = '12px Arial';
            ctx.fillText('RECONSTRUINDO', 0, 75);
        }
        
        ctx.restore();
        
        // Desenha o champion translúcido durante reconstrução
        if (this.champion && progress < 1) {
            ctx.save();
            ctx.globalAlpha = 0.3 + progress * 0.7; // Vai ficando mais opaco
            
            // Filtro de cor roxa
            ctx.filter = `hue-rotate(280deg) saturate(2)`;
            
            if (this.champion.image && this.champion.image.complete) {
                ctx.drawImage(
                    this.champion.image,
                    this.champion.x,
                    this.champion.y,
                    this.champion.width,
                    this.champion.height
                );
            }
            
            ctx.restore();
        }
    }
}

export class CaptainMarvelMissileExplosionEffect extends Effect {
    constructor(x, y, radius, duration, color = 'gold') {
        super('captainMarvelMissileExplosion', x, y, duration);
        this.radius = radius;
        this.color = color;
    }

    draw(ctx) {
        // 'progress' é o equivalente a 'progresso' no primeiro trecho
        const progress = this.getProgress();
        // 'currentRadius' é o raio da explosão em expansão
        const currentRadius = this.radius * progress;
        // 'alpha' é a taxa de desvanecimento (1 ao 0)
        const fade = 1 - progress;

        // Determina as cores RGB para 'gold' ou 'orange' (cor alternativa)
        const baseColorRGB = this.color === 'gold' ? '255,215,0' : '255,100,0';

        // 1. Desenha o Círculo de Preenchimento (Fill)
        ctx.fillStyle = `rgba(${baseColorRGB}, ${0.7 * fade})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
        ctx.fill();

        // 2. Desenha o Contorno (Stroke)
        ctx.strokeStyle = `rgba(${baseColorRGB}, ${0.9 * fade})`;
        ctx.lineWidth = 5 * fade;
        ctx.stroke();
    }
}

    export class ThunderStrikeEffect extends Effect {
        constructor(x, y, duration, radius, color = 'yellow') {
            super('thunderStrike', x, y, duration);
            this.radius = radius;
            this.color = color;
        }

        draw(ctx) {
            const progress = this.getProgress();
            const alpha = 1 - progress;
            const currentRadius = this.radius * progress;

            ctx.strokeStyle = `rgba(255, 255, 0, ${alpha})`;
            ctx.lineWidth = 5 * (1 - progress);
            ctx.shadowColor = `rgba(255, 255, 0, ${alpha})`;
            ctx.shadowBlur = 10;

            ctx.beginPath();
            ctx.arc(this.x, this.y, currentRadius, 0, Math.PI * 2);
            ctx.stroke();

            ctx.shadowBlur = 0;
        }
    }

export class HawkeyeArrowEffect extends Effect {
    constructor(x, y, angle, arrowType = 'normal', duration = 100) {
        super('hawkeyeArrow', x, y, duration);
        this.angle = angle;
        this.arrowType = arrowType; // 'normal', 'explosive', 'shock', 'ice', 'poison'
        this.animationTime = 0;
    }

    update(deltaTime) {
        super.update(deltaTime);
        this.animationTime += deltaTime;
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 1 - progress;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.globalAlpha = alpha;

        // Corpo da flecha
        ctx.beginPath();
        ctx.moveTo(-15, 0);
        ctx.lineTo(15, 0);
        ctx.strokeStyle = '#8B4513'; // Marrom
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Ponta da flecha
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(10, -5);
        ctx.moveTo(15, 0);
        ctx.lineTo(10, 5);
        ctx.strokeStyle = '#C0C0C0'; // Prata
        ctx.lineWidth = 2;
        ctx.stroke();

        // Empenas (penas traseiras)
        ctx.beginPath();
        ctx.moveTo(-15, -4);
        ctx.lineTo(-18, -6);
        ctx.moveTo(-15, 4);
        ctx.lineTo(-18, 6);
        ctx.strokeStyle = '#8B0000'; // Vermelho escuro
        ctx.lineWidth = 2;
        ctx.stroke();

        // Efeitos especiais baseados no tipo
        if (this.arrowType === 'explosive') {
            const glowRadius = Math.sin(this.animationTime / 50) * 3 + 7;
            ctx.beginPath();
            ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 165, 0, 0.5)';
            ctx.shadowColor = 'rgba(255, 165, 0, 0.8)';
            ctx.shadowBlur = 10;
            ctx.fill();
            ctx.shadowBlur = 0;
        } 
        else if (this.arrowType === 'shock') {
            const zzzSize = 5 + Math.sin(this.animationTime / 70) * 3;
            ctx.fillStyle = 'yellow';
            ctx.font = `${zzzSize}px Arial`;
            ctx.textAlign = 'center';
            ctx.shadowColor = 'rgba(255, 255, 0, 0.8)';
            ctx.shadowBlur = 5;
            ctx.fillText('⚡', 0, -15);
            ctx.shadowBlur = 0;
            ctx.textAlign = 'start';
        } 
        else if (this.arrowType === 'ice') {
            // Cristais de gelo
            ctx.strokeStyle = 'rgba(173, 216, 230, 0.9)';
            ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
                const offset = i * 8 - 8;
                ctx.beginPath();
                ctx.moveTo(offset, -5);
                ctx.lineTo(offset, 5);
                ctx.moveTo(offset - 3, -2);
                ctx.lineTo(offset + 3, 2);
                ctx.stroke();
            }
        } 
        else if (this.arrowType === 'poison') {
            // Gotas de veneno
            ctx.fillStyle = 'rgba(0, 255, 0, 0.7)';
            ctx.shadowColor = 'rgba(0, 255, 0, 0.9)';
            ctx.shadowBlur = 5;
            
            ctx.beginPath();
            ctx.arc(-10, 0, 3, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.beginPath();
            ctx.arc(-5, -5, 2, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.beginPath();
            ctx.arc(-5, 5, 2, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.shadowBlur = 0;
        }
        else if (this.arrowType === 'piercing') {
            // Efeito de perfuração - linhas aerodinâmicas
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.lineWidth = 1;
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(-20 - i * 5, 0);
                ctx.lineTo(-15 - i * 5, 0);
                ctx.stroke();
            }
        }

        ctx.restore();
    }
}

export class ArrowTrailEffect extends Effect {
    constructor(x, y, color = 'brown', duration = 200) {
        super('arrowTrail', x, y, duration);
        this.color = color;
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = (1 - progress) * 0.3;
        
        ctx.beginPath();
        ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(139, 69, 19, ${alpha})`;
        ctx.fill();
    }
}

export class ArrowStormEffect extends Effect {
    constructor(x, y, radius, duration, arrowCount, damage, owner, gameManagerInstance) {
        super('arrowStorm', x, y, duration);
        this.radius = radius;
        this.arrowCount = arrowCount;
        this.damage = damage;
        this.owner = owner;
        this.gameManager = gameManagerInstance;
        this.arrows = [];
        this.damageDealt = new Set();
        
        // Cria as flechas que cairão
        for (let i = 0; i < arrowCount; i++) {
            const delay = (duration / arrowCount) * i;
            const angle = Math.random() * Math.PI * 2;
            const distance = Math.random() * radius;
            const targetX = x + Math.cos(angle) * distance;
            const targetY = y + Math.sin(angle) * distance;
            
            const arrowTypes = ['standard', 'explosive', 'shock', 'ice', 'poison'];
            const randomType = arrowTypes[Math.floor(Math.random() * arrowTypes.length)];
            
            this.arrows.push({
                targetX: targetX,
                targetY: targetY,
                currentY: -100, // Começa acima da tela
                fallSpeed: 800 + Math.random() * 400,
                delay: delay,
                spawned: false,
                rotation: Math.random() * Math.PI * 2,
                type: randomType,
                hasHit: false
            });
        }
        
        // Marcador visual no chão
        this.groundMarkerAlpha = 1;
    }

    update(deltaTime) {
        super.update(deltaTime);
        const elapsed = Date.now() - this.startTime;
        
        // Atualiza flechas
        this.arrows.forEach(arrow => {
            if (elapsed >= arrow.delay) {
                arrow.spawned = true;
                
                if (!arrow.hasHit) {
                    arrow.currentY += arrow.fallSpeed * (deltaTime / 1000);
                    arrow.rotation += 0.2 * (deltaTime / 1000);
                    
                    // Verifica se atingiu o chão
                    if (arrow.currentY >= arrow.targetY) {
                        arrow.currentY = arrow.targetY;
                        arrow.hasHit = true;
                        
                        // Aplica dano aos inimigos na área
                        this.gameManager.enemies.forEach(enemy => {
                            const dist = Math.hypot(
                                arrow.targetX - enemy.getCenterX(),
                                arrow.targetY - enemy.getCenterY()
                            );
                            
                            if (dist < 30 && !this.damageDealt.has(`${enemy.id}-${arrow.targetX}-${arrow.targetY}`)) {
                                this.damageDealt.add(`${enemy.id}-${arrow.targetX}-${arrow.targetY}`);
                                
                                // Aplica dano
                                enemy.takeDamage(this.damage, this.owner);
                                
                                // Efeitos específicos por tipo
                                if (arrow.type === 'explosive') {
                                    this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                                        arrow.targetX, arrow.targetY, 40, 200, 'orange'
                                    ));
                                } else if (arrow.type === 'shock') {
                                    if (Math.random() < 0.7) {
                                        enemy.applyStun(1000);
                                        this.gameManager.effects.push(new this.gameManager.StunEffect(
                                            enemy.getCenterX(), enemy.getCenterY(), 1000
                                        ));
                                    }
                                } else if (arrow.type === 'ice') {
                                    if (Math.random() < 0.5) {
                                        enemy.applyStun(2000);
                                    }
                                } else if (arrow.type === 'poison') {
                                    enemy.applyPoison(3, 4000, 500);
                                }
                            }
                        });
                        
                        // Efeito visual de impacto
                        this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                            arrow.targetX, arrow.targetY, 15, this.getArrowColor(arrow.type), 300
                        ));
                    }
                }
            }
        });
        
        // Fade out do marcador
        this.groundMarkerAlpha = 1 - (this.getProgress() * 0.5);
    }

    getArrowColor(type) {
        const colors = {
            'standard': 'brown',
            'explosive': 'orange',
            'shock': 'yellow',
            'ice': 'lightblue',
            'poison': 'lime'
        };
        return colors[type] || 'brown';
    }

    draw(ctx) {
        const progress = this.getProgress();
        
        // ===============================
        // MARCADOR NO CHÃO
        // ===============================
        ctx.save();
        ctx.globalAlpha = this.groundMarkerAlpha;
        
        // Círculo da área
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
        gradient.addColorStop(0, 'rgba(139, 69, 19, 0.3)');
        gradient.addColorStop(0.7, 'rgba(139, 69, 19, 0.2)');
        gradient.addColorStop(1, 'rgba(139, 69, 19, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Contorno pulsante
        const pulse = Math.sin(Date.now() / 200) * 5;
        ctx.strokeStyle = `rgba(200, 150, 0, ${this.groundMarkerAlpha * 0.8})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = 'rgba(200, 150, 0, 0.6)';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius + pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        
        // Símbolo de alvo
        ctx.strokeStyle = `rgba(200, 150, 0, ${this.groundMarkerAlpha})`;
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
            const angle = (Math.PI / 2) * i;
            ctx.beginPath();
            ctx.moveTo(this.x + Math.cos(angle) * 10, this.y + Math.sin(angle) * 10);
            ctx.lineTo(this.x + Math.cos(angle) * 20, this.y + Math.sin(angle) * 20);
            ctx.stroke();
        }
        
        ctx.restore();
        
        // ===============================
        // FLECHAS CAINDO
        // ===============================
        this.arrows.forEach(arrow => {
            if (arrow.spawned && !arrow.hasHit) {
                ctx.save();
                ctx.translate(arrow.targetX, arrow.currentY);
                ctx.rotate(arrow.rotation);
                
                const arrowColor = this.getArrowColor(arrow.type);
                
                // Corpo da flecha
                ctx.strokeStyle = arrowColor === 'brown' ? '#8B4513' : arrowColor;
                ctx.lineWidth = 3;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(-12, 0);
                ctx.lineTo(12, 0);
                ctx.stroke();
                
                // Ponta
                ctx.strokeStyle = '#C0C0C0';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(12, 0);
                ctx.lineTo(8, -4);
                ctx.moveTo(12, 0);
                ctx.lineTo(8, 4);
                ctx.stroke();
                
                // Empenas
                ctx.strokeStyle = '#8B0000';
                ctx.beginPath();
                ctx.moveTo(-12, -3);
                ctx.lineTo(-15, -5);
                ctx.moveTo(-12, 3);
                ctx.lineTo(-15, 5);
                ctx.stroke();
                
                // Efeito visual por tipo
                if (arrow.type === 'explosive') {
                    ctx.fillStyle = `rgba(255, 165, 0, ${0.6 + Math.sin(Date.now() / 100) * 0.4})`;
                    ctx.shadowColor = 'rgba(255, 165, 0, 0.8)';
                    ctx.shadowBlur = 8;
                    ctx.beginPath();
                    ctx.arc(0, 0, 5, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.shadowBlur = 0;
                } else if (arrow.type === 'shock') {
                    ctx.fillStyle = 'yellow';
                    ctx.font = '12px Arial';
                    ctx.textAlign = 'center';
                    ctx.fillText('⚡', 0, -10);
                } else if (arrow.type === 'ice') {
                    ctx.strokeStyle = 'rgba(173, 216, 230, 0.9)';
                    ctx.lineWidth = 2;
                    for (let i = -8; i <= 8; i += 4) {
                        ctx.beginPath();
                        ctx.moveTo(i, -4);
                        ctx.lineTo(i, 4);
                        ctx.stroke();
                    }
                } else if (arrow.type === 'poison') {
                    ctx.fillStyle = 'rgba(0, 255, 0, 0.7)';
                    for (let i = 0; i < 3; i++) {
                        ctx.beginPath();
                        ctx.arc(-8 + i * 4, 0, 2, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
                
                // Rastro de queda
                ctx.strokeStyle = `rgba(200, 200, 200, 0.3)`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(0, -20);
                ctx.stroke();
                
                ctx.restore();
            }
        });
        
        // ===============================
        // TEXTO INFORMATIVO
        // ===============================
        if (progress < 0.2) {
            ctx.fillStyle = `rgba(200, 150, 0, ${1 - progress * 5})`;
            ctx.font = 'bold 18px Arial';
            ctx.textAlign = 'center';
            ctx.shadowColor = 'rgba(200, 150, 0, 0.8)';
            ctx.shadowBlur = 10;
            ctx.fillText('TEMPESTADE DE FLECHAS', this.x, this.y - this.radius - 20);
            ctx.shadowBlur = 0;
        }
    }
}

// ===============================
// 🔮 PEDRA DE ASGARD - TOTEM DE CURA
// ===============================
export class AsgardStoneEffect extends Effect {
    constructor(x, y, radius, duration, particleCount = 20) { // <--- CORREÇÃO: Adicionado 'particleCount' com valor padrão
        super('AsgardStoneEffect', x, y, duration);
        this.radius = radius;
        this.particles = [];
        this.healingBeams = []; // Array para armazenar feixes de cura temporários
        this.runeSymbols = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ'];
        this.orbitingRunes = [];
        this.innerRadius = 10;
        
        // Cria 6 runas orbitantes
        for (let i = 0; i < 6; i++) {
            this.orbitingRunes.push({
                angle: (Math.PI * 2 / 6) * i,
                speed: 0.02 + Math.random() * 0.01,
                symbol: this.runeSymbols[i],
                distance: 35,
                floatOffset: Math.random() * Math.PI * 2
            });
        }
        
        // Partículas de cura flutuantes
        for (let i = 0; i < particleCount; i++) {
            this.particles.push({
                // Posição angular e radial dentro do raio
                angle: Math.random() * Math.PI * 2,
                distance: Math.random() * (radius - this.innerRadius) + this.innerRadius,
                
                speed: 0.001 + Math.random() * 0.003, // Velocidade orbital lenta
                size: 2 + Math.random() * 3,
                alpha: 0.5 + Math.random() * 0.5,
                phase: Math.random() * Math.PI * 2, // Para pulsação de alpha
                // Não precisa de 'offset' para flutuadores, mas 'phase' é essencial
            });
        }
    }
    
    // -------------------------------
    // 🔄 UPDATE
    // -------------------------------
    update(deltaTime) {
        super.update(deltaTime);

        const normalizedDelta = deltaTime / 16; // Normaliza a atualização para 60fps

        // Atualiza a rotação e flutuação das runas
        this.orbitingRunes.forEach(rune => {
            rune.angle += rune.speed * normalizedDelta;
            // Flutuação sutil das runas
            rune.distance = 35 + Math.sin(rune.floatOffset + this.getProgress() * Math.PI * 4) * 3;
        });

        // Atualiza as partículas de cura (pulsação e movimento lento)
        this.particles.forEach(p => {
            p.phase += p.speed * 10 * normalizedDelta; // Pulsação rápida
            p.angle += p.speed * normalizedDelta; // Movimento orbital lento
        });
        
        // Feixes de cura são geralmente adicionados por outra classe (ex: GameManager) 
        // mas esta linha garante que eles podem ser processados se existirem
    }

    // -------------------------------
    // 🎨 DRAW
    // -------------------------------
    draw(ctx) {
        if (this.isComplete) return;

        const progress = this.getProgress();
        // A transparência do efeito aumenta e depois diminui (pulsar no meio)
        const alpha = 0.5 + 0.5 * Math.sin(progress * Math.PI * 4); // Pulsação visual
        
        // 1. Aura Central (Base do Totem)
        ctx.save();
        ctx.globalAlpha = 0.4 * alpha;
        
        // Gradiente radial do centro
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
        gradient.addColorStop(0, 'rgba(150, 255, 200, 1)'); // Centro claro
        gradient.addColorStop(0.7, 'rgba(0, 255, 100, 0.4)'); // Meio verde-água
        gradient.addColorStop(1, 'rgba(0, 255, 100, 0)'); // Borda transparente
        
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.restore();

        // 2. Partículas Flutuantes de Cura
        this.particles.forEach(p => {
            // Pulsação de alpha individual da partícula
            const currentAlpha = p.alpha * alpha * (0.5 + Math.sin(p.phase) * 0.5); 
            if (currentAlpha <= 0.01) return;

            // Converte coordenadas polares para cartesianas
            const px = this.x + Math.cos(p.angle) * p.distance;
            const py = this.y + Math.sin(p.angle) * p.distance;

            ctx.save();
            ctx.globalAlpha = currentAlpha;
            ctx.fillStyle = 'rgba(0, 255, 150, 1)'; 

            // Desenha a partícula
            ctx.beginPath();
            ctx.arc(px, py, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        // 3. Runas Orbitantes
        this.orbitingRunes.forEach(rune => {
            const runeX = this.x + Math.cos(rune.angle) * rune.distance;
            const runeY = this.y + Math.sin(rune.angle) * rune.distance;
            
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = 'white';
            ctx.font = 'bold 16px Arial'; 
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(rune.symbol, runeX, runeY);
            ctx.restore();
        });

        // 4. Desenha Feixes de Cura (se houver)
        this.healingBeams.forEach(beam => {
            // Desenha um feixe ondulado entre a pedra e o alvo
            // Você precisará definir o objeto 'beam' (ex: { target: Champion, offset: number })
            
            ctx.save();
            ctx.strokeStyle = `rgba(0, 255, 100, ${0.8 * alpha})`;
            ctx.lineWidth = 2 + Math.sin(Date.now() / 100) * 0.5; // Linha pulsante
            ctx.lineCap = 'round';
            
            ctx.beginPath();
            // Simples feixe reto para demonstração
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(beam.target.x, beam.target.y);
            ctx.stroke();
            ctx.restore();
        });

        // 5. Brilho central para a 'pedra'
        ctx.save();
        ctx.globalAlpha = 1 * alpha;
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.innerRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// ===============================
// 🌟 RAIO DE CURA (Do Totem para Campeão)
// ===============================


export class HealingBeamEffect extends Effect {
    constructor(fromX, fromY, toX, toY, duration) {
        super(fromX, fromY, duration);
        // coordenadas finais já passadas
        this.toX = toX;
        this.toY = toY;

        // ✅ inicializa explicitamente as coordenadas usadas no draw()
        this.x1 = fromX;
        this.y1 = fromY;
        this.x2 = toX;
        this.y2 = toY;

        this.spawnTime = Date.now(); // ← ADICIONE ESTA LINHA

        this.particles = [];

        // Cria partículas ao longo do raio
        const numParticles = 15;
        for (let i = 0; i < numParticles; i++) {
            this.particles.push({
                progress: i / numParticles,
                size: 2 + Math.random() * 3,
                offset: Math.random() * 10 - 5,
                speed: 0.02 + Math.random() * 0.03,
                phase: Math.random() * Math.PI * 2
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);

        this.particles.forEach(p => {
            p.progress += p.speed;
            if (p.progress > 1) p.progress = 0;
            p.phase += 0.1;
        });

        // Opcional: atualiza endpoints se o efeito for ligado a entidades móveis
        if (this.target && typeof this.target.getCenterX === 'function') {
            this.x2 = this.target.getCenterX();
            this.y2 = this.target.getCenterY();
        }
    }

    draw(ctx) {
        const elapsed = Date.now() - this.spawnTime;
        const progress = Math.min(1, elapsed / this.duration); // ← CORRIJA AQUI
        const alpha = 0.8 * (1 - progress); // ← Agora não será NaN

        // 🛡️ TRAVA DE SEGURANÇA: Verifica se todos os pontos são números
    if (!isFinite(this.x) || !isFinite(this.y) || 
        !isFinite(this.targetX) || !isFinite(this.targetY)) {
        return;
    }

    ctx.save();
    
    
    // Desenha a linha do feixe
    ctx.beginPath();
    ctx.strokeStyle = `rgba(0, 255, 100, ${alpha * 0.5})`;
    ctx.lineWidth = 4;
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.targetX, this.targetY);
    ctx.stroke();

    // Gradiente no ponto de impacto (onde ocorre o erro)
    try {
        const radius = 15 * alpha;
        if (radius > 0) {
            const impactGrad = ctx.createRadialGradient(
                this.targetX, this.targetY, 0,
                this.targetX, this.targetY, radius
            );
            impactGrad.addColorStop(0, `rgba(200, 255, 200, ${alpha})`);
            impactGrad.addColorStop(1, 'rgba(0, 255, 100, 0)');
            
            ctx.fillStyle = impactGrad;
            ctx.beginPath();
            ctx.arc(this.targetX, this.targetY, radius, 0, Math.PI * 2);
            ctx.fill();
        }
    } catch (e) {
        // Ignora erro de renderização de gradiente
    }

        // valida alpha e progress
        const baseAlpha = Math.max(0, Math.min(1, 1 - progress));
        if (baseAlpha <= 0 || progress >= 1) {
            this.isComplete = true;
            return;
        }

        // Use valores seguros para gradient — fallback para coordenadas originais
        const x1 = isFinite(this.x1) ? this.x1 : (isFinite(this.x) ? this.x : 0);
        const y1 = isFinite(this.y1) ? this.y1 : (isFinite(this.y) ? this.y : 0);
        const x2 = isFinite(this.x2) ? this.x2 : (isFinite(this.toX) ? this.toX : x1);
        const y2 = isFinite(this.y2) ? this.y2 : (isFinite(this.toY) ? this.toY : y1);

        // Se ainda não temos números válidos, aborta o desenho (evita crash)
        if (![x1, y1, x2, y2].every(Number.isFinite)) {
            this.isComplete = true;
            return;
        }

        ctx.save();

        // RAIO PRINCIPAL (VERDE CURA)
        const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
        gradient.addColorStop(0, `rgba(100, 255, 150, 1)`);
        gradient.addColorStop(0.5, `rgba(50, 255, 100, 1)`);
        gradient.addColorStop(1, `rgba(100, 255, 150, 1)`);

        ctx.strokeStyle = gradient;
        ctx.lineWidth = 8;
        ctx.shadowColor = 'rgba(50, 255, 100, 0.8)';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // PARTÍCULAS DE CURA
        const numParticles = 8;
        for (let i = 0; i < numParticles; i++) {
            const t = (i / numParticles + progress) % 1;
            const px = x1 + (x2 - x1) * t;
            const py = y1 + (y2 - y1) * t;

            const particleGradient = ctx.createRadialGradient(px, py, 0, px, py, 6);
            particleGradient.addColorStop(0, `rgba(200, 255, 200, ${baseAlpha})`);
            particleGradient.addColorStop(1, `rgba(50, 255, 100, 0)`);

            ctx.fillStyle = particleGradient;
            ctx.beginPath();
            ctx.arc(px, py, 6, 0, Math.PI * 2);
            ctx.fill();
        }

        // SÍMBOLOS DE CURA (+)
        ctx.fillStyle = `rgba(255, 255, 255, ${baseAlpha * 0.9})`;
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(100, 255, 150, 1)';
        ctx.shadowBlur = 10;
        ctx.fillText('+', x2, y2 - 5);
        ctx.shadowBlur = 0;

        ctx.restore();
    }
}



/**
 * 🌀 EFEITO DE CORRENTE AZUL DA JOIA DO ESPAÇO
 * Corrente animada que puxa o inimigo gradualmente
 */
export class SpaceStonePullChainEffect extends Effect {
constructor(startX, startY, endX, endY, targetEnemy, duration) {
    // ✅ VALIDAÇÃO DO DURATION PRIMEIRO
    const validDuration = (isFinite(duration) && duration > 0) ? duration : 2000;
    
    super('spaceStonePullChain', startX, startY, validDuration);
    
    // ✅ VALIDAÇÃO EXPANDIDA DAS COORDENADAS
    if (!isFinite(startX) || !isFinite(startY) || !isFinite(endX) || !isFinite(endY)) {
        console.error('❌ SpaceStonePullChainEffect: Coordenadas inválidas');
        console.log('Valores:', { startX, startY, endX, endY });
        this.isComplete = true;
        this.chainLinks = [];
        this.energyParticles = [];
        return;
    }
    
    // ✅ VALIDAÇÃO DO INIMIGO
    if (!targetEnemy || typeof targetEnemy.getCenterX !== 'function') {
        console.error('❌ SpaceStonePullChainEffect: targetEnemy inválido');
        this.isComplete = true;
        this.chainLinks = [];
        this.energyParticles = [];
        return;
    }
    
    this.startX = startX;
    this.startY = startY;
    this.endX = endX;
    this.endY = endY;
    this.targetEnemy = targetEnemy;
    this.spawnTime = Date.now();
    
    // ✅ INICIALIZAÇÃO GARANTIDA DOS ARRAYS
    this.chainLinks = [];
    this.energyParticles = [];
    
    // ===============================
    // CONFIGURAÇÃO DA CORRENTE
    // ===============================
    this.numLinks = 15;
    this.linkSize = 12;
    
    // Inicializa elos ao longo da linha
    for (let i = 0; i < this.numLinks; i++) {
        const t = i / (this.numLinks - 1);
        this.chainLinks.push({
            x: startX + (endX - startX) * t,
            y: startY + (endY - startY) * t,
            rotation: 0,
            pulsePhase: Math.random() * Math.PI * 2
        });
    }
    
    // Partículas de energia ao redor
    for (let i = 0; i < 20; i++) {
        this.energyParticles.push({
            angle: Math.random() * Math.PI * 2,
            distance: 20 + Math.random() * 30,
            speed: 0.02 + Math.random() * 0.03,
            size: 3 + Math.random() * 4,
            alpha: 0.5 + Math.random() * 0.5
        });
    }
}
    
update(deltaTime) {
    // ✅ VALIDAÇÃO CRÍTICA: Arrays devem existir
    if (!this.chainLinks || !this.energyParticles) {
        console.warn('⚠️ Arrays não inicializados, completando efeito');
        this.isComplete = true;
        return;
    }
    
    const elapsed = Date.now() - this.spawnTime;
    
    if (elapsed >= this.duration) {
        this.isComplete = true;
        return;
    }
    
    // Atualiza posição final se o inimigo ainda existe
    if (this.targetEnemy && this.targetEnemy.hp > 0) {
        this.startX = this.targetEnemy.getCenterX();
        this.startY = this.targetEnemy.getCenterY();
    }
    
    // Atualiza elos da corrente (movimento ondulatório)
    const time = Date.now() / 1000;
    this.chainLinks.forEach((link, i) => {
        const t = i / (this.numLinks - 1);
        
        // Posição base ao longo da linha
        const baseX = this.startX + (this.endX - this.startX) * t;
        const baseY = this.startY + (this.endY - this.startY) * t;
        
        // Onda perpendicular
        const angle = Math.atan2(this.endY - this.startY, this.endX - this.startX);
        const waveOffset = Math.sin(time * 4 + t * Math.PI * 2) * 15;
        
        link.x = baseX + Math.cos(angle + Math.PI / 2) * waveOffset;
        link.y = baseY + Math.sin(angle + Math.PI / 2) * waveOffset;
        
        // Rotação dos elos
        link.rotation += 0.1 * (deltaTime / 16.67);
    });
    
    // Atualiza partículas orbitais
    this.energyParticles.forEach(p => {
        p.angle += p.speed;
    });
}
    
draw(ctx) {
    if (this.isComplete) return;
    
    const elapsed = Date.now() - this.spawnTime;
    const progress = Math.min(elapsed / this.duration, 1);
    
    // ✅ VALIDAÇÃO CRÍTICA: Garante que alpha é um número válido
    let alpha = 1 - progress * 0.3;
    if (!isFinite(alpha) || isNaN(alpha)) {
        alpha = 0.7; // Fallback seguro
    }
    alpha = Math.max(0, Math.min(1, alpha)); // Clamp entre 0 e 1
    
    const time = Date.now() / 1000;
    
    ctx.save();
    
    // ===============================
    // LINHA DE ENERGIA BASE (BRILHO)
    // ===============================
    const baseGradient = ctx.createLinearGradient(
        this.startX, this.startY, 
        this.endX, this.endY
    );
    baseGradient.addColorStop(0, `rgba(100, 200, 255, ${alpha * 0.6})`);
    baseGradient.addColorStop(0.5, `rgba(0, 150, 255, ${alpha * 0.8})`);
    baseGradient.addColorStop(1, `rgba(100, 200, 255, ${alpha * 0.6})`);
    
    ctx.strokeStyle = baseGradient;
    ctx.lineWidth = 15;
    ctx.shadowColor = 'rgba(0, 150, 255, 0.8)';
    ctx.shadowBlur = 25;
    ctx.beginPath();
    ctx.moveTo(this.startX, this.startY);
    ctx.lineTo(this.endX, this.endY);
    ctx.stroke();
    ctx.shadowBlur = 0;
    
    // ===============================
    // CORRENTE DE ELOS METÁLICOS
    // ===============================
    for (let i = 0; i < this.numLinks; i++) {
        const link = this.chainLinks[i];
        let linkAlpha = alpha * (0.9 + Math.sin(time * 5 + link.pulsePhase) * 0.1);
        linkAlpha = Math.max(0, Math.min(1, linkAlpha)); // ✅ Clamp
        
        ctx.save();
        ctx.translate(link.x, link.y);
        ctx.rotate(link.rotation);
        
        // Elo da corrente (formato oval/elipse)
        const linkGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.linkSize);
        linkGradient.addColorStop(0, `rgba(150, 220, 255, ${linkAlpha})`);
        linkGradient.addColorStop(0.6, `rgba(100, 180, 255, ${linkAlpha * 0.8})`);
        linkGradient.addColorStop(1, `rgba(50, 150, 255, ${linkAlpha * 0.5})`);
        
        ctx.fillStyle = linkGradient;
        ctx.strokeStyle = `rgba(200, 240, 255, ${linkAlpha})`;
        ctx.lineWidth = 2;
        ctx.shadowColor = 'rgba(100, 200, 255, 0.8)';
        ctx.shadowBlur = 10;
        
        ctx.beginPath();
        ctx.ellipse(0, 0, this.linkSize, this.linkSize * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // Brilho interno
        ctx.fillStyle = `rgba(255, 255, 255, ${linkAlpha * 0.6})`;
        ctx.beginPath();
        ctx.ellipse(-this.linkSize * 0.3, -this.linkSize * 0.2, 
                   this.linkSize * 0.3, this.linkSize * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
    
    ctx.shadowBlur = 0;
    
    // ===============================
    // LINHAS CONECTANDO OS ELOS
    // ===============================
    ctx.strokeStyle = `rgba(100, 200, 255, ${alpha * 0.7})`;
    ctx.lineWidth = 4;
    
    for (let i = 0; i < this.numLinks - 1; i++) {
        const link1 = this.chainLinks[i];
        const link2 = this.chainLinks[i + 1];
        
        ctx.beginPath();
        ctx.moveTo(link1.x, link1.y);
        ctx.lineTo(link2.x, link2.y);
        ctx.stroke();
    }
    
    // ===============================
    // PARTÍCULAS DE ENERGIA ORBITAL (INÍCIO)
    // ===============================
    this.energyParticles.forEach(p => {
        const px = this.startX + Math.cos(p.angle) * p.distance;
        const py = this.startY + Math.sin(p.angle) * p.distance;
        let particleAlpha = alpha * p.alpha;
        particleAlpha = Math.max(0, Math.min(1, particleAlpha)); // ✅ Clamp
        
        const particleGradient = ctx.createRadialGradient(px, py, 0, px, py, p.size);
        particleGradient.addColorStop(0, `rgba(150, 220, 255, ${particleAlpha})`);
        particleGradient.addColorStop(1, `rgba(100, 200, 255, 0)`);
        
        ctx.fillStyle = particleGradient;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
    });
    
    // ===============================
    // PORTAL DE ORIGEM (AZUL BRILHANTE)
    // ===============================
    const originSize = 30 + Math.sin(time * 6) * 8;
    const originGradient = ctx.createRadialGradient(
        this.startX, this.startY, 0,
        this.startX, this.startY, originSize
    );
    originGradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    originGradient.addColorStop(0.4, `rgba(150, 220, 255, ${alpha * 0.8})`);
    originGradient.addColorStop(1, `rgba(100, 200, 255, 0)`);
    
    ctx.fillStyle = originGradient;
    ctx.shadowColor = 'rgba(100, 200, 255, 1)';
    ctx.shadowBlur = 30;
    ctx.beginPath();
    ctx.arc(this.startX, this.startY, originSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    
    // ===============================
    // PORTAL DE DESTINO (INFINITY ULTRON)
    // ===============================
    const destSize = 25 + Math.sin(time * 6 + Math.PI) * 6;
    const destGradient = ctx.createRadialGradient(
        this.endX, this.endY, 0,
        this.endX, this.endY, destSize
    );
    destGradient.addColorStop(0, `rgba(100, 150, 255, ${alpha})`);
    destGradient.addColorStop(1, `rgba(50, 100, 200, 0)`);
    
    ctx.fillStyle = destGradient;
    ctx.shadowColor = 'rgba(0, 100, 255, 0.8)';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(this.endX, this.endY, destSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    
    // ===============================
    // PULSOS VIAJANDO PELA CORRENTE
    // ===============================
    for (let p = 0; p < 3; p++) {
        const pulseProgress = ((time * 2 + p * 0.33) % 1);
        const pulseX = this.startX + (this.endX - this.startX) * pulseProgress;
        const pulseY = this.startY + (this.endY - this.startY) * pulseProgress;
        const pulseSize = 8 + Math.sin(time * 8 + p) * 3;
        
        const pulseGradient = ctx.createRadialGradient(pulseX, pulseY, 0, pulseX, pulseY, pulseSize);
        pulseGradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        pulseGradient.addColorStop(1, `rgba(150, 220, 255, 0)`);
        
        ctx.fillStyle = pulseGradient;
        ctx.shadowColor = 'rgba(255, 255, 255, 1)';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(pulseX, pulseY, pulseSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }
    
    // ===============================
    // TEXTO DE AVISO (INÍCIO DO EFEITO)
    // ===============================
    if (progress < 0.3) {
        let textAlpha = alpha * (1 - progress * 3);
        textAlpha = Math.max(0, Math.min(1, textAlpha)); // ✅ Clamp
        
        ctx.fillStyle = `rgba(100, 200, 255, ${textAlpha})`;
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(100, 200, 255, 1)';
        ctx.shadowBlur = 12;
        ctx.fillText('💠 PUXÃO ESPACIAL 💠', 
                    this.startX + (this.endX - this.startX) / 2,
                    this.startY + (this.endY - this.startY) / 2 - 30);
        ctx.shadowBlur = 0;
    }
    
    ctx.restore();
}
}

// 💥 Efeito de Impacto: Colapso da Realidade
export class RealityEraseImpactEffect extends Effect {
    constructor(x, y, radius, duration) {
        super(x, y, duration);
        this.radius = radius;
        this.maxRadius = radius * 3; // O raio máximo de distorção
        this.shards = []; // Fragmentos de luz

        // Inicializa os fragmentos de luz (cacos de energia)
        for (let i = 0; i < 10; i++) {
            this.shards.push({
                angle: Math.random() * Math.PI * 2,
                speed: 1 + Math.random() * 2,
                life: 1.0,
                x: x,
                y: y
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        const ratio = this.lifeTime / this.duration; // 1.0 no início, 0.0 no fim

        // O raio colapsa para dentro (inverso da expansão normal)
        this.currentRadius = this.maxRadius * (1 - ratio); 
        
        // Atualiza fragmentos: eles voam para fora
        this.shards.forEach(shard => {
            shard.x += Math.cos(shard.angle) * shard.speed;
            shard.y += Math.sin(shard.angle) * shard.speed;
            shard.life -= 0.05;
        });

        this.shards = this.shards.filter(s => s.life > 0);

        return this.lifeTime > 0;
    }

    draw(ctx) {
        const ratio = this.lifeTime / this.duration;

        ctx.save();
        ctx.translate(this.x, this.y);
        
        // 1. Distorção Circular / Glitch Físico (Ruptura)
        ctx.strokeStyle = `rgba(255, 0, 255, ${ratio * 0.8})`; // Roxo brilhante
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]); // Linha tracejada para o "glitch"
        ctx.beginPath();
        ctx.arc(0, 0, this.currentRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        
        // 2. Fragmentos de Luz (Cacos de Energia)
        this.shards.forEach(shard => {
            ctx.globalAlpha = shard.life;
            ctx.fillStyle = '#FF4500'; // Vermelho-alaranjado
            ctx.beginPath();
            ctx.arc(shard.x - this.x, shard.y - this.y, 2, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.restore();
    }
}

// ==============================================
// 🤯 TEAM UP: FEIXE DE DRENAGEM DO CAOS (Wanda + Emma)
// ==============================================
export class ChaosDrainBeamTeamUpEffect {
    constructor(wanda, emma, gameManager) { 
        this.wanda = wanda;
        this.emma = emma;
        this.gameManager = gameManager;
        
        // Configurações
        this.duration = 5000;      // 5 segundos de duração
        this.drainAmount = 15;     // Dano base por tick
        this.drainInterval = 150;  // Tick rápido (0.15s)
        this.lastDrainTime = 0;    
        
        this.spawnTime = Date.now();
        this.endTime = this.spawnTime + this.duration;
        this.targetEnemy = null; 
        
        // Sistemas de Partículas Visuais
        this.particles = [];       // Partículas de drenagem (Inimigo -> Núcleo)
        this.sparkles = [];        // Faíscas de conexão (Wanda <-> Emma)
        this.corePulse = 0;        // Fase de pulsação do núcleo
        this.glitchLines = [];     // Linhas de distorção de realidade
    }

    update(deltaTime, enemies) {
        // Verifica condições de término
        if (Date.now() > this.endTime || this.wanda.hp <= 0 || this.emma.hp <= 0) { 
            if (this.targetEnemy) this.targetEnemy.isDrained = false;
            return false; 
        }

        // 1. Gerenciamento de Alvo
        if (!this.targetEnemy || this.targetEnemy.hp <= 0 || !this.targetEnemy.isDrained) {
            // Prioriza inimigos com mais HP
            const validEnemies = enemies.filter(e => !e.isDrained && e.hp > 0);
            if (validEnemies.length > 0) {
                this.targetEnemy = validEnemies.sort((a, b) => b.hp - a.hp)[0];
                this.targetEnemy.isDrained = true;
            } else {
                 return false; // Sem alvos, encerra
            }
        }
        
        // 2. Lógica de Dano e Cura
        if (Date.now() > this.lastDrainTime + this.drainInterval) {
            this.lastDrainTime = Date.now();
            
            if (this.targetEnemy && this.targetEnemy.hp > 0) {
                // Dano aumenta com o nível da Wanda
                const finalDrainDamage = this.drainAmount + (this.wanda.level * 3); 
                
                // Aplica dano REAL (ignora armadura - magia do caos)
                this.targetEnemy.takeDamage(finalDrainDamage, this.wanda);
                
                // Cura Wanda e Emma
                const healPerTick = finalDrainDamage * 0.6; 
                this.wanda.heal(healPerTick); 
                this.emma.heal(healPerTick);
                
                // Popups de texto (menos frequentes para não poluir)
                if (Math.random() < 0.3) {
                    this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                        this.targetEnemy.getCenterX(), this.targetEnemy.getCenterY() - 20, 
                        `-${finalDrainDamage.toFixed(0)}`, 'red', 400
                    ));
                }
                
                // Gera partículas de sangue/energia no inimigo
                for(let i=0; i<3; i++) {
                    this.particles.push({
                        x: this.targetEnemy.getCenterX() + (Math.random()-0.5)*30,
                        y: this.targetEnemy.getCenterY() + (Math.random()-0.5)*30,
                        size: 4 + Math.random() * 4,
                        speed: 400 + Math.random() * 200,
                        life: 1.0,
                        type: 'drain' // Tipo drenagem
                    });
                }
            }
        }
        
        // 3. Atualização Visual
        this.corePulse += deltaTime / 200;
        const midX = (this.wanda.getCenterX() + this.emma.getCenterX()) / 2;
        const midY = (this.wanda.getCenterY() + this.emma.getCenterY()) / 2;

        // Atualiza Partículas de Drenagem (Inimigo -> Meio)
        this.particles = this.particles.filter(p => p.life > 0);
        this.particles.forEach(p => {
            const dx = midX - p.x;
            const dy = midY - p.y;
            const dist = Math.hypot(dx, dy);
            
            // Movimento acelerado em direção ao núcleo
            const move = p.speed * (deltaTime / 1000);
            p.x += (dx / dist) * move;
            p.y += (dy / dist) * move;
            
            p.life -= 0.02; // Decaimento
            p.size *= 0.95; // Encolhe ao chegar perto
        });

        // Gera Faíscas de Conexão (Wanda <-> Emma)
        if (Math.random() < 0.4) {
            const t = Math.random(); // Posição na linha (0 a 1)
            this.sparkles.push({
                x: this.wanda.getCenterX() + (this.emma.getCenterX() - this.wanda.getCenterX()) * t,
                y: this.wanda.getCenterY() + (this.emma.getCenterY() - this.wanda.getCenterY()) * t,
                vx: (Math.random() - 0.5) * 50,
                vy: (Math.random() - 0.5) * 50,
                life: 0.5,
                color: Math.random() > 0.5 ? '#ff0000' : '#800080' // Vermelho ou Roxo
            });
        }

        // Atualiza Faíscas
        this.sparkles = this.sparkles.filter(s => s.life > 0);
        this.sparkles.forEach(s => {
            s.x += s.vx * (deltaTime/1000);
            s.y += s.vy * (deltaTime/1000);
            s.life -= deltaTime/1000;
        });

        // Gera Linhas de Glitch (Realidade Quebrada)
        if (Math.random() < 0.1) {
            this.glitchLines.push({
                x: midX + (Math.random() - 0.5) * 200,
                y: midY + (Math.random() - 0.5) * 200,
                width: 50 + Math.random() * 100,
                life: 0.1
            });
        }
        this.glitchLines = this.glitchLines.filter(g => g.life > 0);
        this.glitchLines.forEach(g => g.life -= deltaTime/1000);

        return true; 
    }

    draw(ctx) {
        if (!this.wanda || !this.emma) return;

        const wx = this.wanda.getCenterX();
        const wy = this.wanda.getCenterY();
        const ex = this.emma.getCenterX();
        const ey = this.emma.getCenterY();
        const midX = (wx + ex) / 2;
        const midY = (wy + ey) / 2;
        const time = Date.now() / 1000;

        ctx.save();
        
        // Modo de mistura para brilho intenso
        ctx.globalCompositeOperation = 'lighter';

        // 1. VÍNCULO CAÓTICO (Wanda <-> Emma)
        // Cria um raio elétrico vermelho escuro
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        
        const distance = Math.hypot(ex - wx, ey - wy);
        const steps = 20;
        
        for (let i = 1; i < steps; i++) {
            const t = i / steps;
            const baseX = wx + (ex - wx) * t;
            const baseY = wy + (ey - wy) * t;
            
            // Ruído aleatório para parecer eletricidade instável
            const noise = (Math.sin(time * 20 + i) * 10) * Math.sin(t * Math.PI); 
            
            ctx.lineTo(baseX + noise, baseY + noise);
        }
        ctx.lineTo(ex, ey);
        
        ctx.strokeStyle = 'rgba(255, 0, 50, 0.8)'; // Vermelho Neon
        ctx.lineWidth = 6 + Math.sin(time * 10) * 2;
        ctx.shadowColor = 'red';
        ctx.shadowBlur = 20;
        ctx.stroke();
        
        // Núcleo branco interno do raio
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 0;
        ctx.stroke();

        // 2. NÚCLEO DE DRENAGEM (Centro)
        // Uma esfera negra com bordas vermelhas girando
        const coreSize = 30 + Math.sin(time * 5) * 5;
        
        const coreGrad = ctx.createRadialGradient(midX, midY, 0, midX, midY, coreSize);
        coreGrad.addColorStop(0, 'black'); // Buraco negro no centro
        coreGrad.addColorStop(0.6, 'rgba(139, 0, 0, 1)'); // Vermelho sangue
        coreGrad.addColorStop(1, 'rgba(255, 0, 255, 0)'); // Transparente
        
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(midX, midY, coreSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Anéis de energia orbitando o núcleo
        ctx.save();
        ctx.translate(midX, midY);
        ctx.rotate(time * 3);
        ctx.strokeStyle = 'rgba(255, 0, 100, 0.8)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, coreSize * 1.5, coreSize * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.rotate(Math.PI / 2); // Segundo anel perpendicular
        ctx.beginPath();
        ctx.ellipse(0, 0, coreSize * 1.5, coreSize * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // 3. TENTÁCULOS DE DRENAGEM (Inimigo -> Núcleo)
        // Desenha as partículas sendo sugadas
        this.particles.forEach(p => {
            const alpha = p.life;
            ctx.fillStyle = `rgba(255, 50, 50, ${alpha})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            
            // Rastro
            ctx.strokeStyle = `rgba(100, 0, 0, ${alpha * 0.5})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            // Desenha um pequeno rastro apontando para longe do centro
            const angle = Math.atan2(midY - p.y, midX - p.x);
            ctx.lineTo(p.x - Math.cos(angle) * 20, p.y - Math.sin(angle) * 20);
            ctx.stroke();
        });

        // 4. EFEITOS DE GLITCH (Realidade Instável)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.glitchLines.forEach(g => {
            ctx.fillRect(g.x - g.width/2, g.y, g.width, 2);
        });

        // 5. RESTAURAÇÃO E TEXTO
        ctx.globalCompositeOperation = 'source-over';
        
        // Timer e Nome
        const timeLeft = Math.ceil((this.endTime - Date.now()) / 1000);
        ctx.fillStyle = 'white';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'red';
        ctx.shadowBlur = 10;
        ctx.fillText(`☠️ CHAOS DRAIN: ${timeLeft}s`, midX, midY - coreSize - 20);

        ctx.restore();
    }
}

// ============================================
// 🔥 JEAN GREY - PHOENIX EFFECTS
// ============================================

// Efeito de Chama Cósmica (Ataque Principal)
export class PhoenixFlameEffect extends Effect {
    constructor(sourceX, sourceY, targetX, targetY, duration) {
        super('phoenixFlame', sourceX, sourceY, duration);
        this.targetX = targetX;
        this.targetY = targetY;
        this.particles = [];
        
        // Cria partículas de fogo
        for (let i = 0; i < 15; i++) {
            this.particles.push({
                progress: i / 15,
                speed: 1.5 + Math.random() * 0.5,
                offsetX: (Math.random() - 0.5) * 20,
                offsetY: (Math.random() - 0.5) * 20,
                size: 3 + Math.random() * 4
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        this.particles.forEach(p => {
            p.progress += p.speed * (deltaTime / this.duration);
        });
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 1 - progress;
        
        ctx.save();
        
        // Linha principal de fogo
        const gradient = ctx.createLinearGradient(this.x, this.y, this.targetX, this.targetY);
        gradient.addColorStop(0, `rgba(255, 255, 100, ${alpha})`);
        gradient.addColorStop(0.5, `rgba(255, 150, 0, ${alpha * 0.8})`);
        gradient.addColorStop(1, `rgba(255, 69, 0, ${alpha * 0.6})`);
        
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 15 * (1 - progress * 0.5);
        ctx.shadowColor = 'rgba(255, 100, 0, 0.8)';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.targetX, this.targetY);
        ctx.stroke();
        ctx.shadowBlur = 0;
        
        // Partículas de fogo
        this.particles.forEach(p => {
            if (p.progress <= 1) {
                const px = this.x + (this.targetX - this.x) * p.progress + p.offsetX;
                const py = this.y + (this.targetY - this.y) * p.progress + p.offsetY;
                const particleAlpha = alpha * (1 - p.progress);
                
                const particleGradient = ctx.createRadialGradient(px, py, 0, px, py, p.size);
                particleGradient.addColorStop(0, `rgba(255, 255, 200, ${particleAlpha})`);
                particleGradient.addColorStop(0.5, `rgba(255, 150, 0, ${particleAlpha * 0.7})`);
                particleGradient.addColorStop(1, 'rgba(255, 69, 0, 0)');
                
                ctx.fillStyle = particleGradient;
                ctx.beginPath();
                ctx.arc(px, py, p.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        ctx.restore();
    }
}

// Indicador Visual de Faíscas no Inimigo
export class PhoenixSparkEffect extends Effect {
    constructor(x, y, sparkCount, duration) {
        super('phoenixSpark', x, y, duration);
        this.sparkCount = sparkCount;
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 1 - progress;
        const time = Date.now() / 1000;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // Desenha Faíscas orbitando
        for (let i = 0; i < this.sparkCount; i++) {
            const angle = (Math.PI * 2 / 3) * i + time * 2;
            const radius = 25 + Math.sin(time * 4 + i) * 5;
            const sx = Math.cos(angle) * radius;
            const sy = Math.sin(angle) * radius;
            
            // Faísca individual
            const sparkGradient = ctx.createRadialGradient(sx, sy, 0, sx, sy, 8);
            sparkGradient.addColorStop(0, `rgba(255, 255, 200, ${alpha})`);
            sparkGradient.addColorStop(0.6, `rgba(255, 150, 0, ${alpha * 0.8})`);
            sparkGradient.addColorStop(1, 'rgba(255, 69, 0, 0)');
            
            ctx.fillStyle = sparkGradient;
            ctx.shadowColor = 'rgba(255, 150, 0, 0.8)';
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(sx, sy, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }
        
        // Texto do contador
        if (progress < 0.5) {
            ctx.fillStyle = `rgba(255, 200, 0, ${alpha * (1 - progress * 2)})`;
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.shadowColor = 'rgba(255, 100, 0, 0.8)';
            ctx.shadowBlur = 10;
            ctx.fillText(`🔥 ${this.sparkCount}`, 0, -35);
            ctx.shadowBlur = 0;
        }
        
        ctx.restore();
    }
}

// Explosão de Faíscas
export class PhoenixExplosionEffect extends Effect {
    constructor(x, y, radius, duration) {
        super('phoenixExplosion', x, y, duration);
        this.radius = radius;
        this.flames = [];
        
        // Cria chamas explodindo
        for (let i = 0; i < 20; i++) {
            const angle = (Math.PI * 2 / 20) * i;
            this.flames.push({
                angle: angle,
                distance: 0,
                maxDistance: radius * (0.8 + Math.random() * 0.4),
                speed: 300 + Math.random() * 200,
                size: 8 + Math.random() * 8
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        this.flames.forEach(f => {
            f.distance += f.speed * (deltaTime / 1000);
        });
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 1 - progress;
        
        ctx.save();
        
        // Núcleo da explosão
        const coreSize = 30 + progress * 50;
        const coreGradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, coreSize);
        coreGradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        coreGradient.addColorStop(0.3, `rgba(255, 255, 100, ${alpha * 0.9})`);
        coreGradient.addColorStop(0.6, `rgba(255, 150, 0, ${alpha * 0.6})`);
        coreGradient.addColorStop(1, 'rgba(255, 69, 0, 0)');
        
        ctx.fillStyle = coreGradient;
        ctx.shadowColor = 'rgba(255, 150, 0, 1)';
        ctx.shadowBlur = 40;
        ctx.beginPath();
        ctx.arc(this.x, this.y, coreSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // Chamas explodindo
        this.flames.forEach(f => {
            if (f.distance <= f.maxDistance) {
                const fx = this.x + Math.cos(f.angle) * f.distance;
                const fy = this.y + Math.sin(f.angle) * f.distance;
                const flameAlpha = alpha * (1 - f.distance / f.maxDistance);
                
                const flameGradient = ctx.createRadialGradient(fx, fy, 0, fx, fy, f.size);
                flameGradient.addColorStop(0, `rgba(255, 255, 200, ${flameAlpha})`);
                flameGradient.addColorStop(0.5, `rgba(255, 150, 0, ${flameAlpha * 0.8})`);
                flameGradient.addColorStop(1, 'rgba(255, 69, 0, 0)');
                
                ctx.fillStyle = flameGradient;
                ctx.beginPath();
                ctx.arc(fx, fy, f.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        // Onda de choque flamejante
        const waveRadius = this.radius * progress * 1.2;
        ctx.strokeStyle = `rgba(255, 150, 0, ${alpha * 0.8})`;
        ctx.lineWidth = 5;
        ctx.shadowColor = 'rgba(255, 100, 0, 0.8)';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(this.x, this.y, waveRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        
        ctx.restore();
    }
}

// ============================================
// RAJADA TELECINÉTICA - 3 EXPLOSÕES EM SEQUÊNCIA
// ============================================
export class TelekineticBarrageEffect extends Effect {
    constructor(x, y, radius, damage, explosionCount, delay, stunDuration, slowFactor, slowDuration, owner, gameManager) {
        super('telekineticBarrage', x, y, explosionCount * delay + 1000);
        
        this.radius = radius;
        this.damage = damage;
        this.explosionCount = explosionCount;
        this.delay = delay;
        this.stunDuration = stunDuration;
        this.slowFactor = slowFactor;
        this.slowDuration = slowDuration;
        this.owner = owner;
        this.gameManager = gameManager;
        
        this.currentExplosion = 0;
        this.lastExplosionTime = Date.now();
        this.explosionsTriggered = [];
        
        // Partículas psíquicas
        this.particles = [];
        for (let i = 0; i < 30; i++) {
            this.particles.push({
                angle: Math.random() * Math.PI * 2,
                distance: Math.random() * radius,
                speed: 0.02 + Math.random() * 0.03,
                size: 2 + Math.random() * 4,
                alpha: Math.random()
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        
        // Atualiza partículas
        this.particles.forEach(p => {
            p.angle += p.speed;
            p.distance += Math.sin(Date.now() / 200 + p.angle) * 0.5;
        });
        
        // Trigger explosões em sequência
        const now = Date.now();
        if (this.currentExplosion < this.explosionCount && 
            now - this.lastExplosionTime >= this.delay) {
            
            this.triggerExplosion();
            this.currentExplosion++;
            this.lastExplosionTime = now;
        }
    }

    triggerExplosion() {
        const isFirstExplosion = this.currentExplosion === 0;
        
        // Efeito visual
        this.gameManager.effects.push(new this.gameManager.PhoenixExplosionEffect(
            this.x,
            this.y,
            this.radius,
            800
        ));
        
        // Aplica dano e efeitos
        this.gameManager.enemies.forEach(enemy => {
            const dist = Math.hypot(
                this.x - enemy.getCenterX(),
                this.y - enemy.getCenterY()
            );
            
            if (dist < this.radius) {
                enemy.takeDamage(this.damage, this.owner);
                
                // Aplica 1 Faísca
                if (this.owner.addSpark) {
                    this.owner.addSpark(enemy, this.gameManager.enemies, this.gameManager.effects);
                }
                
                // Primeira explosão: STUN
                if (isFirstExplosion) {
                    enemy.applyStun(this.stunDuration);
                    this.gameManager.effects.push(new this.gameManager.StunEffect(
                        enemy.getCenterX(),
                        enemy.getCenterY(),
                        this.stunDuration
                    ));
                }
                // Segunda e terceira: SLOW
                else {
                    enemy.applySlow(this.slowFactor, this.slowDuration);
                    this.gameManager.effects.push(new this.gameManager.SlowEffect(
                        enemy.getCenterX(),
                        enemy.getCenterY(),
                        this.slowDuration
                    ));
                }
                
                const effectText = isFirstExplosion ? '⚡ STUN!' : '❄️ SLOW!';
                this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                    enemy.getCenterX(),
                    enemy.getCenterY() - 25,
                    effectText,
                    isFirstExplosion ? 'yellow' : 'cyan',
                    1000
                ));
            }
        });
        
        this.explosionsTriggered.push(Date.now());
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 0.6 - progress * 0.4;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // Área marcada (círculo pulsante)
        const pulse = Math.sin(Date.now() / 100) * 5;
        const areaGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius + pulse);
        areaGradient.addColorStop(0, `rgba(255, 150, 0, ${alpha * 0.3})`);
        areaGradient.addColorStop(0.7, `rgba(255, 100, 0, ${alpha * 0.2})`);
        areaGradient.addColorStop(1, 'rgba(255, 69, 0, 0)');
        
        ctx.fillStyle = areaGradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Contorno
        ctx.strokeStyle = `rgba(255, 150, 0, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = 'rgba(255, 100, 0, 0.8)';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        
        // Partículas psíquicas
        this.particles.forEach(p => {
            const px = Math.cos(p.angle) * p.distance;
            const py = Math.sin(p.angle) * p.distance;
            const particleAlpha = alpha * p.alpha;
            
            const particleGradient = ctx.createRadialGradient(px, py, 0, px, py, p.size);
            particleGradient.addColorStop(0, `rgba(255, 200, 100, ${particleAlpha})`);
            particleGradient.addColorStop(1, 'rgba(255, 150, 0, 0)');
            
            ctx.fillStyle = particleGradient;
            ctx.beginPath();
            ctx.arc(px, py, p.size, 0, Math.PI * 2);
            ctx.fill();
        });
        
        // Contador de explosões
        if (this.currentExplosion < this.explosionCount) {
            ctx.fillStyle = `rgba(255, 200, 0, ${alpha})`;
            ctx.font = 'bold 20px Arial';
            ctx.textAlign = 'center';
            ctx.shadowColor = 'rgba(255, 100, 0, 0.8)';
            ctx.shadowBlur = 10;
            ctx.fillText(`${this.currentExplosion + 1}/${this.explosionCount}`, 0, -this.radius - 20);
            ctx.shadowBlur = 0;
        }
        
        ctx.restore();
    }
}

// ===============================
// ⭐ NOVO: EXPLOSÃO DE RENASCIMENTO DA FÊNIX
// ===============================
export class PhoenixRebirthExplosionEffect extends Effect {
    constructor(x, y, radius, duration) {
        super('phoenixRebirthExplosion', x, y, duration);
        this.radius = radius;
        
        // ===== SISTEMA DE CHAMAS DA FÊNIX =====
        this.flames = [];
        for (let i = 0; i < 40; i++) {
            const angle = (Math.PI * 2 / 40) * i;
            this.flames.push({
                angle: angle,
                distance: 0,
                targetDistance: radius * 1.2,
                speed: 300 + Math.random() * 200,
                size: 15 + Math.random() * 20,
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.2,
                lifetime: 0,
                maxLifetime: 0.7 + Math.random() * 0.3
            });
        }
        
        // ===== ONDAS DE FOGO =====
        this.fireWaves = [];
        for (let i = 0; i < 5; i++) {
            this.fireWaves.push({
                radius: 0,
                maxRadius: radius * (1.5 + i * 0.2),
                speed: 400 + i * 50,
                alpha: 1,
                delay: i * 100
            });
        }
        
        // ===== PARTÍCULAS DE CINZAS =====
        this.ashes = [];
        for (let i = 0; i < 60; i++) {
            const angle = Math.random() * Math.PI * 2;
            this.ashes.push({
                x: 0,
                y: 0,
                vx: Math.cos(angle) * (50 + Math.random() * 150),
                vy: Math.sin(angle) * (50 + Math.random() * 150) - 100, // Bias para cima
                size: 2 + Math.random() * 4,
                life: 0,
                maxLife: 1 + Math.random() * 0.5,
                color: Math.random() > 0.5 ? 'orange' : 'red'
            });
        }
        
        // ===== ASAS DA FÊNIX =====
        this.wings = {
            left: [],
            right: []
        };
        
        // Cria pontos das asas
        for (let i = 0; i < 12; i++) {
            const t = i / 12;
            const wingAngle = Math.PI / 3; // 60 graus
            
            this.wings.left.push({
                angle: Math.PI + wingAngle * t,
                distance: radius * 0.8 * (1 - t * 0.5),
                size: 25 - t * 15,
                featherOffset: Math.random() * Math.PI * 2
            });
            
            this.wings.right.push({
                angle: -wingAngle * t,
                distance: radius * 0.8 * (1 - t * 0.5),
                size: 25 - t * 15,
                featherOffset: Math.random() * Math.PI * 2
            });
        }
        
        // ===== RAIOS DE ENERGIA CÓSMICA =====
        this.cosmicRays = [];
        for (let i = 0; i < 24; i++) {
            this.cosmicRays.push({
                angle: (Math.PI * 2 / 24) * i,
                length: 0,
                targetLength: radius * 1.5,
                width: 3 + Math.random() * 5
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        const dt = deltaTime / 1000;
        const progress = this.getProgress();
        
        // ===== ATUALIZA CHAMAS =====
        this.flames.forEach(flame => {
            if (flame.distance < flame.targetDistance) {
                flame.distance += flame.speed * dt;
            }
            flame.rotation += flame.rotationSpeed;
            flame.lifetime += dt;
        });
        
        // ===== ATUALIZA ONDAS DE FOGO =====
        const elapsed = Date.now() - this.startTime;
        this.fireWaves.forEach(wave => {
            if (elapsed >= wave.delay && wave.radius < wave.maxRadius) {
                wave.radius += wave.speed * dt;
                wave.alpha = 1 - (wave.radius / wave.maxRadius);
            }
        });
        
        // ===== ATUALIZA CINZAS =====
        this.ashes.forEach(ash => {
            ash.x += ash.vx * dt;
            ash.y += ash.vy * dt;
            ash.vy += 100 * dt; // Gravidade
            ash.life += dt;
        });
        
        // ===== ATUALIZA RAIOS CÓSMICOS =====
        this.cosmicRays.forEach(ray => {
            if (ray.length < ray.targetLength) {
                ray.length += (ray.targetLength / this.duration) * deltaTime;
            }
        });
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 1 - progress;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // ===============================
        // FASE 1: FLASH INICIAL (0-0.1s)
        // ===============================
        if (progress < 0.1) {
            const flashAlpha = (1 - progress * 10) * 0.9;
            const flashSize = this.radius * 0.5 * (progress * 10);
            
            const flashGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, flashSize);
            flashGradient.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha})`);
            flashGradient.addColorStop(0.5, `rgba(255, 200, 0, ${flashAlpha * 0.8})`);
            flashGradient.addColorStop(1, `rgba(255, 100, 0, 0)`);
            
            ctx.fillStyle = flashGradient;
            ctx.shadowColor = 'rgba(255, 255, 255, 1)';
            ctx.shadowBlur = 40;
            ctx.beginPath();
            ctx.arc(0, 0, flashSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }
        
        // ===============================
        // FASE 2: NÚCLEO DA FÊNIX
        // ===============================
        const coreSize = 30 + Math.sin(Date.now() / 80) * 10;
        const coreGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, coreSize);
        coreGradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        coreGradient.addColorStop(0.3, `rgba(255, 200, 0, ${alpha * 0.9})`);
        coreGradient.addColorStop(0.6, `rgba(255, 100, 0, ${alpha * 0.7})`);
        coreGradient.addColorStop(1, `rgba(200, 0, 0, ${alpha * 0.3})`);
        
        ctx.fillStyle = coreGradient;
        ctx.shadowColor = 'rgba(255, 150, 0, 1)';
        ctx.shadowBlur = 50;
        ctx.beginPath();
        ctx.arc(0, 0, coreSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // ===============================
        // FASE 3: ONDAS DE FOGO
        // ===============================
        this.fireWaves.forEach((wave, index) => {
            if (wave.radius > 0) {
                const waveAlpha = alpha * wave.alpha;
                
                // Onda preenchida
                const waveGradient = ctx.createRadialGradient(0, 0, wave.radius * 0.7, 0, 0, wave.radius);
                waveGradient.addColorStop(0, `rgba(255, 200, 0, 0)`);
                waveGradient.addColorStop(0.5, `rgba(255, 100, 0, ${waveAlpha * 0.4})`);
                waveGradient.addColorStop(1, `rgba(200, 0, 0, 0)`);
                
                ctx.fillStyle = waveGradient;
                ctx.beginPath();
                ctx.arc(0, 0, wave.radius, 0, Math.PI * 2);
                ctx.fill();
                
                // Contorno flamejante
                ctx.strokeStyle = `rgba(255, ${150 - index * 20}, 0, ${waveAlpha})`;
                ctx.lineWidth = 4;
                ctx.shadowColor = `rgba(255, 100, 0, ${waveAlpha})`;
                ctx.shadowBlur = 15;
                ctx.beginPath();
                ctx.arc(0, 0, wave.radius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.shadowBlur = 0;
            }
        });
        
        // ===============================
        // FASE 4: ASAS DA FÊNIX
        // ===============================
        if (progress > 0.2 && progress < 0.8) {
            const wingAlpha = alpha * (1 - Math.abs(progress - 0.5) * 2);
            const wingFlap = Math.sin(Date.now() / 150) * 0.2;
            
            // Desenha asa esquerda
            this.wings.left.forEach((feather, i) => {
                const featherAlpha = wingAlpha * (1 - i / 12);
                const angle = feather.angle + wingFlap;
                const fx = Math.cos(angle) * feather.distance;
                const fy = Math.sin(angle) * feather.distance;
                
                const featherGradient = ctx.createRadialGradient(fx, fy, 0, fx, fy, feather.size);
                featherGradient.addColorStop(0, `rgba(255, 200, 0, ${featherAlpha})`);
                featherGradient.addColorStop(0.5, `rgba(255, 100, 0, ${featherAlpha * 0.7})`);
                featherGradient.addColorStop(1, `rgba(200, 0, 0, 0)`);
                
                ctx.fillStyle = featherGradient;
                ctx.beginPath();
                ctx.arc(fx, fy, feather.size, 0, Math.PI * 2);
                ctx.fill();
            });
            
            // Desenha asa direita
            this.wings.right.forEach((feather, i) => {
                const featherAlpha = wingAlpha * (1 - i / 12);
                const angle = feather.angle - wingFlap;
                const fx = Math.cos(angle) * feather.distance;
                const fy = Math.sin(angle) * feather.distance;
                
                const featherGradient = ctx.createRadialGradient(fx, fy, 0, fx, fy, feather.size);
                featherGradient.addColorStop(0, `rgba(255, 200, 0, ${featherAlpha})`);
                featherGradient.addColorStop(0.5, `rgba(255, 100, 0, ${featherAlpha * 0.7})`);
                featherGradient.addColorStop(1, `rgba(200, 0, 0, 0)`);
                
                ctx.fillStyle = featherGradient;
                ctx.beginPath();
                ctx.arc(fx, fy, feather.size, 0, Math.PI * 2);
                ctx.fill();
            });
        }
        
        // ===============================
        // FASE 5: CHAMAS DA FÊNIX
        // ===============================
        this.flames.forEach(flame => {
            if (flame.lifetime < flame.maxLifetime) {
                const flameAlpha = alpha * (1 - flame.lifetime / flame.maxLifetime);
                const fx = Math.cos(flame.angle) * flame.distance;
                const fy = Math.sin(flame.angle) * flame.distance;
                
                ctx.save();
                ctx.translate(fx, fy);
                ctx.rotate(flame.rotation);
                
                // Chama (forma de lágrima)
                const flameGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, flame.size);
                flameGradient.addColorStop(0, `rgba(255, 255, 200, ${flameAlpha})`);
                flameGradient.addColorStop(0.4, `rgba(255, 150, 0, ${flameAlpha * 0.8})`);
                flameGradient.addColorStop(0.7, `rgba(255, 50, 0, ${flameAlpha * 0.5})`);
                flameGradient.addColorStop(1, `rgba(150, 0, 0, 0)`);
                
                ctx.fillStyle = flameGradient;
                ctx.beginPath();
                ctx.moveTo(0, -flame.size);
                ctx.bezierCurveTo(
                    flame.size * 0.5, -flame.size * 0.5,
                    flame.size * 0.5, flame.size * 0.5,
                    0, flame.size
                );
                ctx.bezierCurveTo(
                    -flame.size * 0.5, flame.size * 0.5,
                    -flame.size * 0.5, -flame.size * 0.5,
                    0, -flame.size
                );
                ctx.closePath();
                ctx.fill();
                
                ctx.restore();
            }
        });
        
        // ===============================
        // FASE 6: RAIOS CÓSMICOS
        // ===============================
        this.cosmicRays.forEach(ray => {
            if (ray.length > 0) {
                const rayAlpha = alpha * 0.7;
                const endX = Math.cos(ray.angle) * ray.length;
                const endY = Math.sin(ray.angle) * ray.length;
                
                ctx.strokeStyle = `rgba(255, 200, 0, ${rayAlpha})`;
                ctx.lineWidth = ray.width;
                ctx.shadowColor = 'rgba(255, 150, 0, 0.8)';
                ctx.shadowBlur = 20;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(endX, endY);
                ctx.stroke();
                ctx.shadowBlur = 0;
            }
        });
        
        // ===============================
        // FASE 7: PARTÍCULAS DE CINZAS
        // ===============================
        this.ashes.forEach(ash => {
            if (ash.life < ash.maxLife) {
                const ashAlpha = alpha * (1 - ash.life / ash.maxLife);
                
                const ashGradient = ctx.createRadialGradient(ash.x, ash.y, 0, ash.x, ash.y, ash.size);
                if (ash.color === 'orange') {
                    ashGradient.addColorStop(0, `rgba(255, 150, 0, ${ashAlpha})`);
                    ashGradient.addColorStop(1, `rgba(255, 100, 0, 0)`);
                } else {
                    ashGradient.addColorStop(0, `rgba(255, 50, 0, ${ashAlpha})`);
                    ashGradient.addColorStop(1, `rgba(200, 0, 0, 0)`);
                }
                
                ctx.fillStyle = ashGradient;
                ctx.beginPath();
                ctx.arc(ash.x, ash.y, ash.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        // ===============================
        // FASE 8: SÍMBOLO DA FÊNIX (CENTRO)
        // ===============================
        if (progress > 0.15 && progress < 0.7) {
            const symbolAlpha = alpha * Math.sin(progress * Math.PI);
            
            ctx.fillStyle = `rgba(255, 200, 0, ${symbolAlpha})`;
            ctx.font = 'bold 60px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.shadowColor = 'rgba(255, 150, 0, 1)';
            ctx.shadowBlur = 30;
            ctx.fillText('🔥', 0, 0);
            ctx.shadowBlur = 0;
        }
        
        // ===============================
        // FASE 9: TEXTO
        // ===============================
        if (progress < 0.3) {
            ctx.fillStyle = `rgba(255, 200, 0, ${alpha * (1 - progress * 3)})`;
            ctx.font = 'bold 24px Arial';
            ctx.textAlign = 'center';
            ctx.shadowColor = 'rgba(255, 150, 0, 1)';
            ctx.shadowBlur = 20;
            ctx.fillText('⚡ RENASCIMENTO DA FÊNIX ⚡', 0, -this.radius - 30);
            ctx.shadowBlur = 0;
        }
        
        ctx.restore();
    }
}

// ===============================
// ⭐ ONDA PSÍQUICA (ROSA ELEGANTE)
// ===============================
export class PsychicWaveEffect extends Effect {
    constructor(x, y, radius, duration) {
        super('psychicWave', x, y, duration);
        this.radius = radius;
        this.waves = [];
        this.particles = [];
        
        // ===== ONDAS CONCÊNTRICAS ELEGANTES =====
        for (let i = 0; i < 4; i++) {
            this.waves.push({
                radius: 0,
                maxRadius: radius * (1 + i * 0.2),
                speed: 350 + i * 30,
                alpha: 1,
                delay: i * 80
            });
        }
        
        // ===== PARTÍCULAS PSÍQUICAS FLUTUANTES =====
        for (let i = 0; i < 30; i++) {
            const angle = (Math.PI * 2 / 30) * i;
            this.particles.push({
                angle: angle,
                distance: 0,
                targetDistance: radius * 0.9,
                speed: 200 + Math.random() * 100,
                size: 3 + Math.random() * 5,
                alpha: 0.8 + Math.random() * 0.2,
                rotation: Math.random() * Math.PI * 2
            });
        }
        
        // ===== SÍMBOLOS PSI ORBITANDO =====
        this.psiSymbols = ['Ψ', 'Ω', 'Φ', 'Δ'];
        this.symbolPositions = [];
        for (let i = 0; i < 4; i++) {
            this.symbolPositions.push({
                angle: (Math.PI * 2 / 4) * i,
                distance: 0,
                targetDistance: radius * 0.7,
                speed: 250
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        const dt = deltaTime / 1000;
        const elapsed = Date.now() - this.startTime;
        
        // ===== ATUALIZA ONDAS =====
        this.waves.forEach(wave => {
            if (elapsed >= wave.delay && wave.radius < wave.maxRadius) {
                wave.radius += wave.speed * dt;
                wave.alpha = 1 - (wave.radius / wave.maxRadius);
            }
        });
        
        // ===== ATUALIZA PARTÍCULAS =====
        this.particles.forEach(p => {
            if (p.distance < p.targetDistance) {
                p.distance += p.speed * dt;
            }
            p.rotation += 0.05;
        });
        
        // ===== ATUALIZA SÍMBOLOS =====
        this.symbolPositions.forEach(s => {
            if (s.distance < s.targetDistance) {
                s.distance += s.speed * dt;
            }
        });
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 1 - progress;
        const time = Date.now() / 1000;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // ===============================
        // NÚCLEO PSÍQUICO CENTRAL
        // ===============================
        const coreSize = 20 + Math.sin(time * 5) * 5;
        const coreGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, coreSize);
        coreGradient.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.9})`);
        coreGradient.addColorStop(0.4, `rgba(255, 150, 200, ${alpha * 0.7})`);
        coreGradient.addColorStop(1, `rgba(255, 105, 180, 0)`);
        
        ctx.fillStyle = coreGradient;
        ctx.shadowColor = 'rgba(255, 105, 180, 0.8)';
        ctx.shadowBlur = 25;
        ctx.beginPath();
        ctx.arc(0, 0, coreSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // ===============================
        // ONDAS ELEGANTES ROSA
        // ===============================
        this.waves.forEach((wave, index) => {
            if (wave.radius > 0) {
                const waveAlpha = alpha * wave.alpha;
                
                // Onda preenchida com gradiente suave
                const waveGradient = ctx.createRadialGradient(
                    0, 0, wave.radius * 0.8,
                    0, 0, wave.radius
                );
                waveGradient.addColorStop(0, `rgba(255, 192, 203, 0)`);
                waveGradient.addColorStop(0.5, `rgba(255, 150, 200, ${waveAlpha * 0.3})`);
                waveGradient.addColorStop(1, `rgba(255, 105, 180, 0)`);
                
                ctx.fillStyle = waveGradient;
                ctx.beginPath();
                ctx.arc(0, 0, wave.radius, 0, Math.PI * 2);
                ctx.fill();
                
                // Contorno brilhante
                ctx.strokeStyle = `rgba(255, 182, 193, ${waveAlpha * 0.8})`;
                ctx.lineWidth = 3 - index * 0.5;
                ctx.shadowColor = 'rgba(255, 105, 180, 0.6)';
                ctx.shadowBlur = 12;
                ctx.beginPath();
                ctx.arc(0, 0, wave.radius, 0, Math.PI * 2);
                ctx.stroke();
                ctx.shadowBlur = 0;
            }
        });
        
        // ===============================
        // PARTÍCULAS PSÍQUICAS FLUTUANTES
        // ===============================
        this.particles.forEach(p => {
            if (p.distance > 0) {
                const px = Math.cos(p.angle + time) * p.distance;
                const py = Math.sin(p.angle + time) * p.distance;
                const particleAlpha = alpha * p.alpha * (1 - p.distance / p.targetDistance);
                
                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(p.rotation);
                
                // Partícula com glow
                const particleGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size);
                particleGradient.addColorStop(0, `rgba(255, 200, 220, ${particleAlpha})`);
                particleGradient.addColorStop(0.6, `rgba(255, 150, 200, ${particleAlpha * 0.6})`);
                particleGradient.addColorStop(1, 'rgba(255, 105, 180, 0)');
                
                ctx.fillStyle = particleGradient;
                ctx.beginPath();
                ctx.arc(0, 0, p.size, 0, Math.PI * 2);
                ctx.fill();
                
                ctx.restore();
            }
        });
        
        // ===============================
        // SÍMBOLOS PSI ORBITANDO
        // ===============================
        this.symbolPositions.forEach((pos, index) => {
            if (pos.distance > 0) {
                const sx = Math.cos(pos.angle + time * 0.5) * pos.distance;
                const sy = Math.sin(pos.angle + time * 0.5) * pos.distance;
                const floatY = Math.sin(time * 3 + index) * 5;
                const symbolAlpha = alpha * (1 - pos.distance / pos.targetDistance);
                
                ctx.save();
                ctx.translate(sx, sy + floatY);
                ctx.rotate(time * 2);
                
                ctx.fillStyle = `rgba(255, 150, 200, ${symbolAlpha})`;
                ctx.font = 'bold 20px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.shadowColor = 'rgba(255, 105, 180, 0.8)';
                ctx.shadowBlur = 15;
                ctx.fillText(this.psiSymbols[index], 0, 0);
                ctx.shadowBlur = 0;
                
                ctx.restore();
            }
        });
        
        // ===============================
        // LINHAS DE ENERGIA CONECTANDO
        // ===============================
        ctx.strokeStyle = `rgba(255, 192, 203, ${alpha * 0.3})`;
        ctx.lineWidth = 1;
        for (let i = 0; i < 12; i++) {
            const lineAngle = (Math.PI * 2 / 12) * i + time;
            const innerR = 15;
            const outerR = this.radius * 0.8;
            
            ctx.beginPath();
            ctx.moveTo(Math.cos(lineAngle) * innerR, Math.sin(lineAngle) * innerR);
            ctx.lineTo(Math.cos(lineAngle) * outerR, Math.sin(lineAngle) * outerR);
            ctx.stroke();
        }
        
        ctx.restore();
    }
}

// ===============================
// ⭐ VÓRTICE DE IMPACTO (AZUL BRUTAL)
// ===============================
export class VortexImpactEffect extends Effect {
    constructor(sourceX, sourceY, targetX, targetY, duration) {
        super('vortexImpact', sourceX, sourceY, duration);
        this.targetX = targetX;
        this.targetY = targetY;
        this.spirals = [];
        this.lightningBolts = [];
        this.shockwaves = [];
        
        // ===== ESPIRAIS DE SUCÇÃO =====
        for (let i = 0; i < 3; i++) {
            this.spirals.push({
                turns: 4,
                startRadius: 100,
                endRadius: 0,
                progress: 0,
                speed: 2 + i * 0.3,
                offset: i * (Math.PI * 2 / 3)
            });
        }
        
        // ===== RAIOS DE ENERGIA =====
        for (let i = 0; i < 8; i++) {
            this.lightningBolts.push({
                angle: (Math.PI * 2 / 8) * i,
                segments: 6,
                jagged: true
            });
        }
        
        // ===== ONDAS DE CHOQUE NO IMPACTO =====
        for (let i = 0; i < 3; i++) {
            this.shockwaves.push({
                radius: 0,
                maxRadius: 150,
                speed: 400,
                delay: 500 + i * 100 // Só aparecem após 0.5s (no impacto)
            });
        }
    }

    update(deltaTime) {
        super.update(deltaTime);
        const dt = deltaTime / 1000;
        const elapsed = Date.now() - this.startTime;
        
        // ===== ATUALIZA ESPIRAIS =====
        this.spirals.forEach(spiral => {
            spiral.progress += spiral.speed * dt;
            if (spiral.progress > 1) spiral.progress = 1;
        });
        
        // ===== ATUALIZA ONDAS DE CHOQUE =====
        this.shockwaves.forEach(wave => {
            if (elapsed >= wave.delay && wave.radius < wave.maxRadius) {
                wave.radius += wave.speed * dt;
            }
        });
    }

    draw(ctx) {
        const progress = this.getProgress();
        const alpha = 1 - progress;
        const time = Date.now() / 1000;
        
        // ===============================
        // FASE 1: SUCÇÃO (0-0.5s) - NA ORIGEM
        // ===============================
        if (progress < 0.5) {
            ctx.save();
            ctx.translate(this.x, this.y);
            
            const pullProgress = progress * 2; // 0 a 1 nos primeiros 0.5s
            
            // Vórtice central
            const vortexSize = 40 * (1 - pullProgress);
            const vortexGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, vortexSize);
            vortexGradient.addColorStop(0, `rgba(0, 150, 255, ${alpha * 0.9})`);
            vortexGradient.addColorStop(0.5, `rgba(0, 100, 200, ${alpha * 0.6})`);
            vortexGradient.addColorStop(1, `rgba(0, 50, 150, 0)`);
            
            ctx.fillStyle = vortexGradient;
            ctx.shadowColor = 'rgba(0, 150, 255, 0.8)';
            ctx.shadowBlur = 30;
            ctx.beginPath();
            ctx.arc(0, 0, vortexSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            
            // Espirais de sucção
            this.spirals.forEach((spiral, index) => {
                ctx.strokeStyle = `rgba(100, 200, 255, ${alpha * (1 - spiral.progress)})`;
                ctx.lineWidth = 4;
                ctx.shadowColor = 'rgba(0, 150, 255, 0.6)';
                ctx.shadowBlur = 15;
                
                ctx.beginPath();
                for (let t = 0; t <= spiral.progress; t += 0.02) {
                    const angle = spiral.offset + t * Math.PI * 2 * spiral.turns;
                    const radius = spiral.startRadius * (1 - t);
                    const px = Math.cos(angle) * radius;
                    const py = Math.sin(angle) * radius;
                    
                    if (t === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.stroke();
                ctx.shadowBlur = 0;
            });
            
            // Partículas sendo sugadas
            for (let i = 0; i < 20; i++) {
                const particleAngle = (Math.PI * 2 / 20) * i + time * 3;
                const particleDist = 80 * (1 - pullProgress) + Math.sin(time * 5 + i) * 10;
                const px = Math.cos(particleAngle) * particleDist;
                const py = Math.sin(particleAngle) * particleDist;
                
                ctx.fillStyle = `rgba(150, 220, 255, ${alpha * (1 - pullProgress)})`;
                ctx.beginPath();
                ctx.arc(px, py, 3, 0, Math.PI * 2);
                ctx.fill();
            }
            
            ctx.restore();
        }
        
        // ===============================
        // FASE 2: TRAJETÓRIA (0.5-0.7s) - LINHA DE ENERGIA
        // ===============================
        if (progress >= 0.5 && progress < 0.7) {
            const trajectProgress = (progress - 0.5) / 0.2; // 0 a 1 nessa fase
            
            ctx.save();
            
            // Linha de energia conectando origem ao alvo
            ctx.strokeStyle = `rgba(0, 200, 255, ${alpha})`;
            ctx.lineWidth = 8;
            ctx.shadowColor = 'rgba(0, 150, 255, 1)';
            ctx.shadowBlur = 25;
            
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            
            // Linha com zigzag
            const segments = 10;
            for (let i = 1; i <= segments; i++) {
                const t = i / segments;
                const midX = this.x + (this.targetX - this.x) * t * trajectProgress;
                const midY = this.y + (this.targetY - this.y) * t * trajectProgress;
                const offset = Math.sin(t * Math.PI * 4 + time * 10) * 8;
                
                const angle = Math.atan2(this.targetY - this.y, this.targetX - this.x);
                const perpX = midX + Math.cos(angle + Math.PI / 2) * offset;
                const perpY = midY + Math.sin(angle + Math.PI / 2) * offset;
                
                ctx.lineTo(perpX, perpY);
            }
            ctx.stroke();
            ctx.shadowBlur = 0;
            
            ctx.restore();
        }
        
        // ===============================
        // FASE 3: IMPACTO (0.7-1s) - NO ALVO
        // ===============================
        if (progress >= 0.7) {
            ctx.save();
            ctx.translate(this.targetX, this.targetY);
            
            const impactProgress = (progress - 0.7) / 0.3;
            
            // Explosão central
            const explosionSize = 50 * impactProgress;
            const explosionGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, explosionSize);
            explosionGradient.addColorStop(0, `rgba(255, 255, 255, ${alpha * (1 - impactProgress)})`);
            explosionGradient.addColorStop(0.4, `rgba(100, 200, 255, ${alpha * 0.7})`);
            explosionGradient.addColorStop(1, `rgba(0, 100, 200, 0)`);
            
            ctx.fillStyle = explosionGradient;
            ctx.shadowColor = 'rgba(0, 200, 255, 1)';
            ctx.shadowBlur = 40;
            ctx.beginPath();
            ctx.arc(0, 0, explosionSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            
            // Raios de impacto
            this.lightningBolts.forEach(bolt => {
                const boltLength = 80 * impactProgress;
                
                ctx.strokeStyle = `rgba(150, 220, 255, ${alpha})`;
                ctx.lineWidth = 4;
                ctx.shadowColor = 'rgba(0, 150, 255, 0.8)';
                ctx.shadowBlur = 20;
                
                ctx.beginPath();
                ctx.moveTo(0, 0);
                
                // Raio com segmentos irregulares
                for (let i = 1; i <= bolt.segments; i++) {
                    const t = i / bolt.segments;
                    const baseX = Math.cos(bolt.angle) * boltLength * t;
                    const baseY = Math.sin(bolt.angle) * boltLength * t;
                    const jaggedness = (Math.random() - 0.5) * 15;
                    
                    ctx.lineTo(
                        baseX + Math.cos(bolt.angle + Math.PI / 2) * jaggedness,
                        baseY + Math.sin(bolt.angle + Math.PI / 2) * jaggedness
                    );
                }
                ctx.stroke();
                ctx.shadowBlur = 0;
            });
            
            // Ondas de choque
            this.shockwaves.forEach(wave => {
                if (wave.radius > 0) {
                    const waveAlpha = alpha * (1 - wave.radius / wave.maxRadius);
                    
                    ctx.strokeStyle = `rgba(0, 150, 255, ${waveAlpha})`;
                    ctx.lineWidth = 6;
                    ctx.shadowColor = 'rgba(0, 200, 255, 0.6)';
                    ctx.shadowBlur = 15;
                    ctx.beginPath();
                    ctx.arc(0, 0, wave.radius, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.shadowBlur = 0;
                }
            });
            
            ctx.restore();
        }
    }
}

// 🎯 LASER DE MARCAÇÃO ORBITAL
export class TargetLaserEffect extends Effect {
    constructor(x, y, duration, color) {
        super(x, y, duration);
        this.color = color;
        this.pulsePhase = 0;
        this.rings = [];
        
        // Cria anéis concêntricos
        for (let i = 0; i < 5; i++) {
            this.rings.push({
                radius: 20 + i * 25,
                speed: 0.02 + i * 0.01,
                phase: Math.random() * Math.PI * 2
            });
        }
    }
    
    update(deltaTime) {
        this.lifetime -= deltaTime;
        this.pulsePhase += 0.05;
        
        this.rings.forEach(ring => {
            ring.phase += ring.speed;
        });
        
        return this.lifetime > 0;
    }
    
    draw(ctx) {
        const alpha = Math.min(1, this.lifetime / 500);
        
        ctx.save();
        ctx.translate(this.x, this.y);
        
        // Cruz de mira central
        ctx.strokeStyle = `rgba(100, 200, 255, ${alpha})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = 'cyan';
        ctx.shadowBlur = 15;
        
        const crossSize = 30;
        ctx.beginPath();
        ctx.moveTo(-crossSize, 0);
        ctx.lineTo(crossSize, 0);
        ctx.moveTo(0, -crossSize);
        ctx.lineTo(0, crossSize);
        ctx.stroke();
        
        // Anéis rotativos
        this.rings.forEach((ring, i) => {
            const ringAlpha = alpha * (1 - i * 0.15);
            ctx.strokeStyle = `rgba(100, 200, 255, ${ringAlpha})`;
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.lineDashOffset = -ring.phase * 50;
            
            ctx.beginPath();
            ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
            ctx.stroke();
        });
        
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;
        
        // Texto de alerta
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('🎯 ALVO MARCADO', 0, -60);
        
        ctx.restore();
    }
}

// 🚀 MÍSSIL ORBITAL (VISUAL)
export class OrbitalMissileEffect extends Effect {
    constructor(startX, startY, targetX, targetY, duration) {
        super(targetX, targetY, duration);
        this.startX = startX;
        this.startY = startY;
        this.targetX = targetX;
        this.targetY = targetY;
        this.progress = 0;
        this.trailParticles = [];
    }
    
    update(deltaTime) {

        const dt = isFinite(deltaTime) ? deltaTime / 1000 : 0.016; // Fallback para ~60fps
    
        this.trailParticles = this.trailParticles.filter(p => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= 0.03; // Redução fixa de vida
            return p.life > 0;
        });

        this.lifetime -= deltaTime;
        this.progress = 1 - (this.lifetime / this.duration);
        
        // Adiciona partículas de trail
        const currentX = this.startX + (this.targetX - this.startX) * this.progress;
        const currentY = this.startY + (this.targetY - this.startY) * this.progress;
        
        this.trailParticles.push({
            x: currentX + (Math.random() - 0.5) * 15,
            y: currentY + (Math.random() - 0.5) * 15,
            life: 1,
            size: 4 + Math.random() * 4,
            vx: (Math.random() - 0.5) * 30,
            vy: Math.random() * 50
        });
        
        // Atualiza partículas
        this.trailParticles = this.trailParticles.filter(p => {
            p.x += p.vx * (deltaTime / 1000);
            p.y += p.vy * (deltaTime / 1000);
            p.life -= 0.03;
            return p.life > 0;
        });
        
        return this.lifetime > 0;
    }
    
    draw(ctx) {
        const currentX = this.startX + (this.targetX - this.startX) * this.progress;
        const currentY = this.startY + (this.targetY - this.startY) * this.progress;
        
        ctx.save();
        
        this.trailParticles.forEach(p => {
        // CORREÇÃO: Validar se as coordenadas e tamanho são números válidos antes de criar o gradiente
        if (!isFinite(p.x) || !isFinite(p.y) || !isFinite(p.size) || p.size <= 0) {
            return; // Pula esta partícula se os dados estiverem corrompidos
        }

        try {
            const particleGradient = ctx.createRadialGradient(
                p.x, p.y, 0, 
                p.x, p.y, p.size
            );
            
            // Garante que o alpha (p.life) também seja válido
            const alpha = isFinite(p.life) ? Math.max(0, p.life) : 0;
            
            particleGradient.addColorStop(0, `rgba(255, 150, 0, ${alpha})`);
            particleGradient.addColorStop(1, `rgba(255, 100, 0, 0)`);
            
            ctx.fillStyle = particleGradient;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        } catch (e) {
            // Silencia erros de gradiente para evitar crash do game loop
        }
    });
        
        // Míssil (corpo branco brilhante)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.shadowColor = 'orange';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(currentX, currentY, 8, 0, Math.PI * 2);
        ctx.fill();
        
        // Núcleo interno
        ctx.fillStyle = 'rgba(255, 255, 255, 1)';
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.arc(currentX, currentY, 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

// EM effects.js - ADICIONE ESTAS DUAS CLASSES NO FINAL DO ARQUIVO (antes do export):

/**
 * 🌱 KINETIC SURGE TRAP - Armadilha de Energia da Mulher Invisível
 */
export class KineticSurgeTrap extends Effect {
    constructor(x, y, duration, totalDamage, target, owner, gameManager) {
        super('kineticSurgeTrap', x, y, duration * 1000);

        this.target = target;
        this.owner = owner;
        this.gameManager = gameManager;
        this.totalDamage = totalDamage;
        this.damagePerSecond = totalDamage / duration;
        this.lastDamageTime = 0;
        this.damageInterval = 0.5;
        this.life = duration * 1000;

        this.phase = 'opening';
        this.openProgress = 0;
        this.crushProgress = 0;
        this.closeProgress = 0;

        // Esferas ao redor do inimigo
        this.orbs = Array.from({ length: 6 }, (_, i) => ({
            angle: (Math.PI * 2 / 6) * i,
            radius: 55 + Math.random() * 10,
            pulseOffset: Math.random() * Math.PI * 2
        }));

        // Fios de conexão entre esferas
        this.wires = [];
        for (let i = 0; i < 6; i++) {
            this.wires.push({ from: i, to: (i + 1) % 6 });
        }

        // Fragmentos de recompensa (criados ao fim)
        this.rewardFragments = [];
        this.rewardSpawned = false;

        if (!target.isTrappedByKinetic) {
            target.isTrappedByKinetic = true;
            target.savedVx = target.vx || 0;
            target.savedVy = target.vy || 0;
            target.vx = 0;
            target.vy = 0;
        }
    }

    update(deltaTime) {
        if (this.isComplete) return;

        this.life -= deltaTime;
        this.lastDamageTime += deltaTime / 1000;

        const totalDuration = this.duration / 1000;
        const elapsed = totalDuration - (this.life / 1000);

        if (elapsed < 0.5) {
            this.phase = 'opening';
            this.openProgress = Math.min(elapsed / 0.5, 1);
        } else if (elapsed < totalDuration - 0.5) {
            this.phase = 'crushing';
            this.crushProgress = Math.sin(elapsed * 8) * 0.5 + 0.5;
        } else {
            this.phase = 'closing';
            this.closeProgress = Math.min((elapsed - (totalDuration - 0.5)) / 0.5, 1);
        }

        // Mantém inimigo preso
        if (this.target && this.target.hp > 0) {
            this.target.x = this.x - (this.target.width / 2);
            this.target.y = this.y - (this.target.height / 2);
            this.target.vx = 0;
            this.target.vy = 0;
        }

        // Dano por tick
        if (this.lastDamageTime >= this.damageInterval && this.target && this.target.hp > 0) {
            const damage = this.damagePerSecond * this.damageInterval;
            this.target.takeDamage(damage, this.owner);
            this.gameManager.effects.push(new TextPopEffect(
                this.x, this.y - 35,
                `-${Math.round(damage)}`,
                'cyan', 400
            ));
            this.lastDamageTime = 0;
        }

        // Atualiza fragmentos de recompensa
        this.rewardFragments = this.rewardFragments.filter(f => {
            f.x += f.vx * (deltaTime / 1000);
            f.y += f.vy * (deltaTime / 1000);
            f.life -= deltaTime;
            return f.life > 0;
        });

        // Fim da habilidade
        if (this.life <= 0) {
            if (this.target && this.target.isTrappedByKinetic) {
                this.target.isTrappedByKinetic = false;
                this.target.vx = this.target.savedVx || 0;
                this.target.vy = this.target.savedVy || 0;
            }

            // Espinhos no local
            this.gameManager.effects.push(new KineticSpikes(this.x, this.y, 2000, this.gameManager));

            // Cura o JOGO (baseHealth) não Sue
            if (this.gameManager.baseHealth !== undefined) {
                this.gameManager.baseHealth = Math.min(
                    this.gameManager.maxBaseHealth || 100,
                    this.gameManager.baseHealth + 2
                );
                this.gameManager.effects.push(new TextPopEffect(
                    this.x, this.y - 55,
                    '+2 ❤️ Base',
                    '#00ff88', 900
                ));
            }

            // Dinheiro
            if (this.gameManager.gold !== undefined) {
                const goldReward = 15;
                this.gameManager.gold += goldReward;
                this.gameManager.effects.push(new TextPopEffect(
                    this.x, this.y - 75,
                    `+${goldReward} 💰`,
                    'gold', 900
                ));
            }

            // Fragmentos voando para Sue
            if (this.owner) {
                for (let i = 0; i < 8; i++) {
                    const angle = (Math.PI * 2 / 8) * i;
                    const speed = 80 + Math.random() * 60;
                    const dx = this.owner.getCenterX() - this.x;
                    const dy = this.owner.getCenterY() - this.y;
                    const dist = Math.hypot(dx, dy) || 1;
                    this.rewardFragments.push({
                        x: this.x + Math.cos(angle) * 20,
                        y: this.y + Math.sin(angle) * 20,
                        vx: (dx / dist) * speed,
                        vy: (dy / dist) * speed,
                        life: 600,
                        maxLife: 600,
                        color: i % 2 === 0 ? 'cyan' : 'gold',
                        size: 3 + Math.random() * 2
                    });
                }
            }

            this.isComplete = true;
            return;
        }
    }

    draw(ctx) {
        if (!isFinite(this.x) || !isFinite(this.y)) return;

        const time = Date.now() / 1000;
        ctx.save();

        // Progresso das fases
        let orbScale = 0;
        if (this.phase === 'opening') orbScale = this.openProgress;
        else if (this.phase === 'crushing') orbScale = 1 - this.crushProgress * 0.15;
        else if (this.phase === 'closing') orbScale = 1 - this.closeProgress;

        // ── Anel de pressão (distorção de ar) ──
        if (this.phase === 'crushing') {
            const waveR = 60 + this.crushProgress * 20;
            const waveAlpha = (1 - this.crushProgress) * 0.3;
            ctx.strokeStyle = `rgba(120, 200, 255, ${waveAlpha})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, waveR, 0, Math.PI * 2);
            ctx.stroke();
        }

        // ── Fios de energia entre esferas ──
        if (orbScale > 0.3) {
            const wireAlpha = (orbScale - 0.3) / 0.7;
            this.wires.forEach(w => {
                const a = this.orbs[w.from];
                const b = this.orbs[w.to];
                const compress = this.phase === 'crushing' ? (1 - this.crushProgress * 0.3) : 1;
                const ax = this.x + Math.cos(a.angle + time * 0.3) * a.radius * orbScale * compress;
                const ay = this.y + Math.sin(a.angle + time * 0.3) * a.radius * orbScale * compress;
                const bx = this.x + Math.cos(b.angle + time * 0.3) * b.radius * orbScale * compress;
                const by = this.y + Math.sin(b.angle + time * 0.3) * b.radius * orbScale * compress;

                if (!isFinite(ax) || !isFinite(ay) || !isFinite(bx) || !isFinite(by)) return;

                ctx.strokeStyle = `rgba(100, 200, 255, ${wireAlpha * 0.6})`;
                ctx.lineWidth = 1.5;
                ctx.setLineDash([4, 3]);
                ctx.beginPath();
                ctx.moveTo(ax, ay);
                ctx.lineTo(bx, by);
                ctx.stroke();
                ctx.setLineDash([]);
            });
        }

        // ── Esferas cristalinas ──
        this.orbs.forEach(orb => {
            const compress = this.phase === 'crushing' ? (1 - this.crushProgress * 0.3) : 1;
            const ox = this.x + Math.cos(orb.angle + time * 0.3) * orb.radius * orbScale * compress;
            const oy = this.y + Math.sin(orb.angle + time * 0.3) * orb.radius * orbScale * compress;
            const sz = (8 + Math.sin(time * 4 + orb.pulseOffset) * 2) * orbScale;

            if (!isFinite(ox) || !isFinite(oy) || sz <= 0) return;

            try {
                const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, sz);
                g.addColorStop(0, 'rgba(220, 240, 255, 0.95)');
                g.addColorStop(0.4, 'rgba(100, 180, 255, 0.7)');
                g.addColorStop(1, 'rgba(60, 130, 255, 0.2)');
                ctx.fillStyle = g;
            } catch (e) {
                ctx.fillStyle = 'rgba(100, 180, 255, 0.7)';
            }

            ctx.shadowColor = 'rgba(100, 200, 255, 0.9)';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(ox, oy, sz, 0, Math.PI * 2);
            ctx.fill();

            // Padrão hexagonal dentro da esfera
            if (sz > 4) {
                ctx.strokeStyle = `rgba(180, 230, 255, ${orbScale * 0.5})`;
                ctx.lineWidth = 0.8;
                ctx.shadowBlur = 0;
                for (let h = 0; h < 6; h++) {
                    const ha = (Math.PI / 3) * h + time;
                    const hx = ox + Math.cos(ha) * sz * 0.6;
                    const hy = oy + Math.sin(ha) * sz * 0.6;
                    ctx.beginPath();
                    ctx.moveTo(ox, oy);
                    ctx.lineTo(hx, hy);
                    ctx.stroke();
                }
            }
        });

        // ── Núcleo central ──
        const coreSize = (12 + Math.sin(time * 8) * 3) * Math.max(orbScale, 0.1);
        if (isFinite(coreSize) && coreSize > 0) {
            try {
                const cg = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, coreSize);
                cg.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
                cg.addColorStop(0.5, 'rgba(150, 210, 255, 0.6)');
                cg.addColorStop(1, 'rgba(80, 160, 255, 0.2)');
                ctx.fillStyle = cg;
            } catch (e) {
                ctx.fillStyle = 'rgba(150, 210, 255, 0.6)';
            }
            ctx.shadowColor = 'rgba(150, 210, 255, 0.9)';
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.arc(this.x, this.y, coreSize, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.shadowBlur = 0;

        // ── Fragmentos de recompensa voando ──
        this.rewardFragments.forEach(f => {
            const fa = f.life / f.maxLife;
            ctx.fillStyle = f.color === 'cyan'
                ? `rgba(100, 220, 255, ${fa})`
                : `rgba(255, 210, 60, ${fa})`;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.size * fa, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.restore();
    }
}

/**
 * 🌵 KINETIC SPIKES - Espinhos de Energia
 */
export class KineticSpikes extends Effect {
    constructor(x, y, duration, gameManager) {
        super('kineticSpikes', x, y, duration);
        this.gameManager = gameManager;
        this.spikeCount = 14;
        this.maxHeight = 38;
        this.spikes = Array.from({ length: 14 }, (_, i) => ({
            angle: (Math.PI * 2 / 14) * i + (Math.random() - 0.5) * 0.3,
            radius: 15 + Math.random() * 12,
            heightMult: 0.6 + Math.random() * 0.6,
            delay: Math.random() * 0.3
        }));
    }

    update(deltaTime) {
        super.update(deltaTime);
    }

    draw(ctx) {
        if (!isFinite(this.x) || !isFinite(this.y)) return;

        const p = this.getProgress();
        const alpha = p < 0.15
            ? p / 0.15                    // surge
            : 1 - ((p - 0.15) / 0.85);   // some
        const time = Date.now() / 1000;

        ctx.save();

        this.spikes.forEach(sp => {
            const spawnP = Math.max(0, p - sp.delay);
            if (spawnP <= 0) return;

            const baseX = this.x + Math.cos(sp.angle) * sp.radius;
            const baseY = this.y + Math.sin(sp.angle) * sp.radius;
            const h = this.maxHeight * sp.heightMult * Math.min(spawnP / 0.2, 1);
            const tipX = baseX + Math.cos(sp.angle) * h * 0.3;
            const tipY = baseY - h;

            if (!isFinite(baseX) || !isFinite(baseY) || !isFinite(tipX) || !isFinite(tipY)) return;

            try {
                const g = ctx.createLinearGradient(baseX, baseY, tipX, tipY);
                g.addColorStop(0, `rgba(60, 160, 255, ${alpha * 0.5})`);
                g.addColorStop(0.5, `rgba(120, 210, 255, ${alpha * 0.85})`);
                g.addColorStop(1, `rgba(210, 240, 255, ${alpha})`);
                ctx.strokeStyle = g;
            } catch (e) {
                ctx.strokeStyle = `rgba(120, 210, 255, ${alpha})`;
            }

            ctx.lineWidth = 3 + sp.heightMult * 2;
            ctx.lineCap = 'round';
            ctx.shadowColor = `rgba(100, 200, 255, ${alpha * 0.7})`;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.moveTo(baseX, baseY);
            ctx.lineTo(tipX, tipY);
            ctx.stroke();

            // Brilho no topo
            ctx.fillStyle = `rgba(220, 245, 255, ${alpha * 0.9})`;
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(tipX, tipY, 2, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

// ====================================
// 👻 VÉU FANTÁSTICO — ONDA DE EXPANSÃO
// ====================================
export class VeilWaveEffect extends Effect {
    constructor(x, y) {
        super('veilWave', x, y, 900);
    }
    draw(ctx) {
        const p = this.getProgress();
        const radius = p * 180;
        const alpha = (1 - p) * 0.6;
        ctx.save();
        // Onda principal
        ctx.strokeStyle = `rgba(100, 200, 255, ${alpha})`;
        ctx.lineWidth = 3 * (1 - p);
        ctx.shadowColor = 'rgba(100,200,255,0.8)';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        // Onda interna
        ctx.strokeStyle = `rgba(200, 240, 255, ${alpha * 0.5})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(this.x, this.y, radius * 0.6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

// ====================================
// 👻 VÉU FANTÁSTICO — CAMPO SENSORIAL (F4 presente)
// ====================================
export class VeilSensorFieldEffect extends Effect {
    constructor(x, y, radius) {
        super('veilSensorField', x, y, 8000);
        this.radius = radius;
        this.rotation = 0;
    }
    update(deltaTime) {
        super.update(deltaTime);
        this.rotation += deltaTime * 0.0005;
    }
    draw(ctx) {
        const p = this.getProgress();
        const alpha = (1 - p) * 0.25;
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        // Campo circular translúcido
        const grad = ctx.createRadialGradient(0, 0, this.radius * 0.5, 0, 0, this.radius);
        grad.addColorStop(0, `rgba(100, 200, 255, ${alpha * 0.3})`);
        grad.addColorStop(0.7, `rgba(80, 180, 255, ${alpha})`);
        grad.addColorStop(1, `rgba(60, 150, 255, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();
        // Borda pulsante
        ctx.strokeStyle = `rgba(150, 220, 255, ${alpha * 1.5})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }
}

// ====================================
// 👻 PULSO DE COOLDOWN — morte no alcance
// ====================================
export class VeilCooldownPulseEffect extends Effect {
    constructor(fromX, fromY, toX, toY) {
        super('veilCooldownPulse', fromX, fromY, 600);
        this.toX = toX;
        this.toY = toY;
        this.fragments = Array.from({ length: 6 }, (_, i) => ({
            angle: (Math.PI * 2 / 6) * i,
            dist: 0
        }));
    }
    draw(ctx) {
        const p = this.getProgress();
        // Linha de energia do inimigo até Sue
        const cx = this.x + (this.toX - this.x) * p;
        const cy = this.y + (this.toY - this.y) * p;
        const alpha = 1 - p;
        ctx.save();
        ctx.strokeStyle = `rgba(100, 200, 255, ${alpha * 0.8})`;
        ctx.lineWidth = 2;
        ctx.shadowColor = 'rgba(100,200,255,0.9)';
        ctx.shadowBlur = 8;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(cx, cy);
        ctx.stroke();
        ctx.setLineDash([]);
        // Fragmentos girando no destino
        if (p > 0.6) {
            const spinP = (p - 0.6) / 0.4;
            ctx.translate(this.toX, this.toY);
            this.fragments.forEach(f => {
                const r = spinP * 20;
                const fx = Math.cos(f.angle + spinP * Math.PI * 4) * r;
                const fy = Math.sin(f.angle + spinP * Math.PI * 4) * r;
                ctx.fillStyle = `rgba(180, 230, 255, ${(1 - spinP) * 0.9})`;
                ctx.beginPath();
                ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
                ctx.fill();
            });
        }
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

// ====================================
// 👻 CONTORNO DE INIMIGO REVELADO
// ====================================
export class VeilRevealOutlineEffect extends Effect {
    constructor(x, y) {
        super('veilRevealOutline', x, y, 1500);
    }
    draw(ctx) {
        const p = this.getProgress();
        const alpha = 1 - p;
        const pulse = 0.6 + Math.sin(Date.now() / 120) * 0.4;
        ctx.save();
        ctx.strokeStyle = `rgba(100, 220, 255, ${alpha * pulse})`;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = 'rgba(100,220,255,0.9)';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 18 + p * 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

// ====================================
// 🔵 ARMADILHA CINÉTICA — ESFERA DE FORÇA
// ====================================
export class ForceSphereEffect extends Effect {
    constructor(x, y, duration, damage, owner, target, gameManager) {
        super('forceSphere', x, y, duration);
        this.damage = damage;
        this.owner = owner;
        this.target = target;
        this.gameManager = gameManager;

        this.sphereRadius = 90;
        this.rotation = 0;
        this.pulseTimer = 0;
        this.pulseActive = false;
        this.damageTimer = 0;
        this.damageInterval = 600; // ms entre dano
        this.fragmentAngles = Array.from({ length: 10 }, (_, i) => ({
            angle: (Math.PI * 2 / 10) * i,
            speed: 0.8 + Math.random() * 0.6,
            radius: 28 + Math.random() * 14,
            size: 2 + Math.random() * 2
        }));

        // Prende inimigo
        if (target && !target.isTrappedByKinetic) {
            target.isTrappedByKinetic = true;
            target.savedVx = target.vx || 0;
            target.savedVy = target.vy || 0;
            target.vx = 0;
            target.vy = 0;
        }
    }

    update(deltaTime) {
        if (this.isComplete) return;
        super.update(deltaTime);

        this.rotation += deltaTime * 0.0015;
        this.pulseTimer += deltaTime;
        this.damageTimer += deltaTime;

        // Pulso a cada 800ms
        if (this.pulseTimer >= 800) {
            this.pulseActive = true;
            this.pulseTimer = 0;
            setTimeout(() => { this.pulseActive = false; }, 200);
        }

        // Mantém inimigo no centro
        if (this.target && this.target.hp > 0) {
            this.target.x = this.x - (this.target.width / 2);
            this.target.y = this.y - (this.target.height / 2);
            this.target.vx = 0;
            this.target.vy = 0;
        }

        // Dano contínuo
        if (this.damageTimer >= this.damageInterval) {
            this.gameManager.enemies.forEach(enemy => {
                const dist = Math.hypot(enemy.getCenterX() - this.x, enemy.getCenterY() - this.y);
                if (dist <= this.sphereRadius) {
                    enemy.takeDamage(this.damage, this.owner);
                    this.gameManager.effects.push(new TextPopEffect(
                        enemy.getCenterX(), enemy.getCenterY() - 20,
                        `-${Math.round(this.damage)}`, 'cyan', 400
                    ));
                }
            });
            this.damageTimer = 0;
        }

        // Libera ao fim
        if (this.isComplete && this.target && this.target.isTrappedByKinetic) {
            this.target.isTrappedByKinetic = false;
            this.target.vx = this.target.savedVx || 0;
            this.target.vy = this.target.savedVy || 0;
        }
    }

    draw(ctx) {
        if (!isFinite(this.x) || !isFinite(this.y)) return;

        const time = Date.now() / 1000;
        const p = this.getProgress();
        const alpha = p < 0.1 ? p / 0.1 : p > 0.85 ? (1 - p) / 0.15 : 1;
        const pulse = this.pulseActive ? 1.08 : 1;
        const r = this.sphereRadius * pulse;

        ctx.save();

        // ── Aura externa de pressão ──
        try {
            const aura = ctx.createRadialGradient(this.x, this.y, r * 0.6, this.x, this.y, r * 1.5);
            aura.addColorStop(0, `rgba(80, 160, 255, ${alpha * 0.15})`);
            aura.addColorStop(1, `rgba(60, 120, 255, 0)`);
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(this.x, this.y, r * 1.5, 0, Math.PI * 2);
            ctx.fill();
        } catch (e) {}

        // ── Esfera translúcida principal ──
        try {
            const sg = ctx.createRadialGradient(this.x - r * 0.3, this.y - r * 0.3, 0, this.x, this.y, r);
            sg.addColorStop(0, `rgba(200, 235, 255, ${alpha * 0.25})`);
            sg.addColorStop(0.5, `rgba(100, 180, 255, ${alpha * 0.18})`);
            sg.addColorStop(1, `rgba(60, 130, 255, ${alpha * 0.08})`);
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
            ctx.fill();
        } catch (e) {}

        // ── Borda da esfera ──
        ctx.strokeStyle = `rgba(130, 210, 255, ${alpha * 0.85})`;
        ctx.lineWidth = 2;
        ctx.shadowColor = 'rgba(100, 200, 255, 0.9)';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
        ctx.stroke();

        // ── Padrão hexagonal na superfície ──
        ctx.shadowBlur = 0;
        const hexCount = 8;
        for (let i = 0; i < hexCount; i++) {
            const ha = (Math.PI * 2 / hexCount) * i + this.rotation;
            const hx = this.x + Math.cos(ha) * r * 0.85;
            const hy = this.y + Math.sin(ha) * r * 0.85;
            ctx.strokeStyle = `rgba(160, 220, 255, ${alpha * 0.4})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            for (let v = 0; v < 6; v++) {
                const va = (Math.PI / 3) * v + ha;
                const vx = hx + Math.cos(va) * 9;
                const vy = hy + Math.sin(va) * 9;
                if (v === 0) ctx.moveTo(vx, vy);
                else ctx.lineTo(vx, vy);
            }
            ctx.closePath();
            ctx.stroke();
        }

        // ── Linhas de órbita girando ──
        for (let o = 0; o < 3; o++) {
            const oa = this.rotation * (1 + o * 0.4) + (Math.PI * 2 / 3) * o;
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(oa);
            ctx.strokeStyle = `rgba(120, 200, 255, ${alpha * 0.5})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(0, 0, r * 0.9, r * 0.3, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // ── Onda de pulso de pressão ──
        if (this.pulseActive) {
            ctx.strokeStyle = `rgba(180, 230, 255, ${alpha * 0.7})`;
            ctx.lineWidth = 3;
            ctx.shadowColor = 'rgba(150, 220, 255, 0.8)';
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(this.x, this.y, r * 1.05, 0, Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;
        }

        // ── Fragmentos de luz orbitando ──
        this.fragmentAngles.forEach(f => {
            const fa = f.angle + time * f.speed;
            const fx = this.x + Math.cos(fa) * f.radius;
            const fy = this.y + Math.sin(fa) * f.radius;
            if (!isFinite(fx) || !isFinite(fy)) return;
            ctx.fillStyle = `rgba(180, 230, 255, ${alpha * 0.75})`;
            ctx.beginPath();
            ctx.arc(fx, fy, f.size, 0, Math.PI * 2);
            ctx.fill();
        });

        // ── Distorção visual dentro (reflexos quebrados) ──
        if (this.target && this.target.hp > 0) {
            for (let d = 0; d < 3; d++) {
                const da = this.rotation * 2 + (Math.PI * 2 / 3) * d;
                const dx = this.x + Math.cos(da) * 8;
                const dy = this.y + Math.sin(da) * 6;
                ctx.strokeStyle = `rgba(150, 210, 255, ${alpha * 0.2})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(dx, dy, 6, 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        ctx.restore();
    }
}

export class HerbieSpikeTrap {
    constructor(x, y, spikeType, config, gameManager, owner) {
        // ✅ SEM extends Effect — sem necessidade de super()
        this.id = Date.now() + Math.random();
        this.x = x;
        this.y = y;
        this.spikeType = spikeType;
        this.config = config;
        this.gameManager = gameManager;
        this.owner = owner;

        this.isActive = true;
        this.spawnTime = Date.now();
        this.lifetime = (config.spikeLifetime && config.spikeLifetime[spikeType]) || 15000;

        // Serrado
        this.serratedActive = false;
        this.serratedStartTime = 0;
        this.serratedTimer = 0;

        // Elástico
        this.elasticJumpsLeft = 0;
        this.elasticLastTarget = null;
        this.elasticTimer = 0;
        this.elasticDone = false;

        // Phantom
        this.triggerRadius = 25;

        // Visual
        this.pulsePhase = Math.random() * Math.PI * 2;
        this.rotation = Math.random() * Math.PI * 2;
    }

    get isExpired() {
        return !this.isActive || (Date.now() - this.spawnTime > this.lifetime);
    }

    get color() {
        const colors = {
            standard:     '#cccccc',
            serrated:     '#cc4400',
            heavy:        '#6688ff',
            elastic:      '#00ccff',
            incandescent: '#ff8800',
            impact:       '#ff3333',
            phantom:      '#cc00ff',
        };
        return colors[this.spikeType] || '#cccccc';
    }

    get emoji() {
        const emojis = {
            standard:     '🔩',
            serrated:     '⚙️',
            heavy:        '🔷',
            elastic:      '💠',
            incandescent: '🔶',
            impact:       '🟥',
            phantom:      '🟣',
        };
        return emojis[this.spikeType] || '🔹';
    }

    update(deltaTime, enemies) {
        if (this.isExpired) return;

        const now = Date.now();

        // --- Serrado: continua dando dano em série ---
        if (this.spikeType === 'serrated' && this.serratedActive) {
            this.serratedTimer += deltaTime;
            if (this.serratedTimer >= (this.config.serratedTickRate || 400)) {
                this.serratedTimer = 0;
                let hit = 0;
                for (const enemy of enemies) {
                    if (hit >= (this.config.serratedMaxTargets || 6)) break;
                    if (enemy.hp <= 0) continue;
                    const dist = Math.hypot(this.x - enemy.getCenterX(), this.y - enemy.getCenterY());
                    if (dist < 90) {
                        const dmg = (this.config.spikeDamage && this.config.spikeDamage.serrated) || 7;
                        enemy.takeDamage(dmg, this.owner);
                        this._popText(enemy, dmg, '#ff6600');
                        hit++;
                    }
                }
            }
            if (now - this.serratedStartTime > (this.config.serratedDuration || 4000)) {
                this.isActive = false;
            }
            return;
        }

        // --- Elástico: saltos em cadeia ---
        if (this.spikeType === 'elastic' && this.elasticJumpsLeft > 0) {
            this.elasticTimer += deltaTime;
            if (this.elasticTimer >= 250) {
                this.elasticTimer = 0;
                this._doElasticJump(enemies);
            }
            return;
        }

        // --- Colisão padrão ---
        for (const enemy of enemies) {
            if (enemy.hp <= 0) continue;
            const dist = Math.hypot(this.x - enemy.getCenterX(), this.y - enemy.getCenterY());
            if (dist < this.triggerRadius + 15) {
                this._trigger(enemy, enemies);
                break;
            }
        }
    }

    // ── _updateChase ─────────────────────────────────────────────
    // Adicione este método NOVO dentro da classe HerbieSpikeTrap:

    _updateChase(dt, enemies) {
        // Encontra inimigo mais próximo dentro do chaseRange
        let nearest    = null;
        let nearestDist = Infinity;

        for (const enemy of enemies) {
            if (enemy.hp <= 0) continue;
            const dist = Math.hypot(this.x - enemy.getCenterX(), this.y - enemy.getCenterY());
            if (dist < nearestDist) {
                nearestDist = dist;
                nearest     = enemy;
            }
        }

        // Espinho fantasma só persegue se MUITO perto (range menor)
        const effectiveRange = this.spikeType === 'phantom'
            ? this.chaseRange * 0.7
            : this.chaseRange;

        if (nearest && nearestDist < effectiveRange) {
            this.isChasing   = true;
            this.chaseTarget = nearest;

            // Move em direção ao alvo
            const angle = Math.atan2(
                nearest.getCenterY() - this.y,
                nearest.getCenterX() - this.x
            );
            const speed = this.chaseSpeed;

            // Espinho pesado: movimento lento mas com "trampolim"
            // (pequeno burst de velocidade a cada 1.5s)
            let finalSpeed = speed;
            if (this.spikeType === 'heavy') {
                if (!this.heavyBurstTimer) this.heavyBurstTimer = 0;
                this.heavyBurstTimer += dt * 1000;
                if (this.heavyBurstTimer > 1500) {
                    this.heavyBurstTimer = 0;
                    finalSpeed = speed * 3.5; // Burst breve
                }
            }

            this.x += Math.cos(angle) * finalSpeed * dt;
            this.y += Math.sin(angle) * finalSpeed * dt;

            // Rotaciona o espinho na direção do movimento (visual)
            this.rotation = angle + Math.PI / 2;

        } else {
            this.isChasing   = false;
            this.chaseTarget = null;
            // Drift lento aleatório quando ocioso
            if (!this.driftAngle) this.driftAngle = Math.random() * Math.PI * 2;
            this.x += Math.cos(this.driftAngle) * 4 * dt;
            this.y += Math.sin(this.driftAngle) * 4 * dt;
        }
    }
    _trigger(enemy, enemies) {
        const dmg = (this.config.spikeDamage && this.config.spikeDamage[this.spikeType]) || 10;

        switch (this.spikeType) {

            case 'standard': {
                enemy.takeDamage(dmg, this.owner);
                this._popText(enemy, dmg, '#ffffff');

                // Núcleo Adaptativo: 33% de confundir
                if (Math.random() < 0.33 && !enemy.isConfused) {
                    if (typeof enemy.applyDisorient === 'function') {
                        enemy.applyDisorient(3000);
                    } else {
                        enemy.applyStun(3000);
                    }
                    if (this.gameManager.effects) {
                        this.gameManager.effects.push(new this.gameManager.ConfuseEffect(
                            enemy.getCenterX(), enemy.getCenterY(), 3000, 'cyan'
                        ));
                        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                            enemy.getCenterX(), enemy.getCenterY() - 30,
                            '😵 CONFUSO!', '#00ffff', 800
                        ));
                    }
                }

                this.isActive = false;
                break;
            }

            case 'serrated': {
                this.serratedActive = true;
                this.serratedStartTime = Date.now();
                this.serratedTimer = 0;
                // não desativa — o modo serrado cuida disso
                break;
            }

            case 'heavy': {
                const isShielded = (enemy.shield > 0) || enemy.hasShield || enemy.isShielded;
                const finalDmg = isShielded ? dmg * 2.1 : dmg;
                enemy.takeDamage(finalDmg, this.owner);
                this._popText(enemy, finalDmg, isShielded ? '#8888ff' : '#ffffff');
                if (isShielded && this.gameManager.effects) {
                    this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                        enemy.getCenterX(), enemy.getCenterY() - 35,
                        '💥 ANTI-ARMADURA!', '#8888ff', 900
                    ));
                }
                this.isActive = false;
                break;
            }

            case 'elastic': {
                enemy.takeDamage(dmg, this.owner);
                this._popText(enemy, dmg, '#00ccff');
                this.elasticLastTarget = enemy;
                this.elasticJumpsLeft = (this.config.elasticJumps || 3) - 1;
                // Muda de "espinho no chão" para "modo salto"
                // A posição atual passa a ser o alvo atingido
                this.x = enemy.getCenterX();
                this.y = enemy.getCenterY();
                if (this.elasticJumpsLeft <= 0) this.isActive = false;
                break;
            }

            case 'incandescent': {
                enemy.takeDamage(dmg, this.owner);
                this._popText(enemy, dmg, '#ff8800');
                // Queimadura contínua
                enemy.isBurning = true;
                enemy.burnDps = (this.config.incandestBurnDps || 5);
                enemy.burnEndTime = Date.now() + (this.config.incandestBurnDuration || 3000);
                // Efeito visual
                if (this.gameManager.effects && this.gameManager.AuraFireParticleEffect) {
                    this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                        enemy.getCenterX(), enemy.getCenterY(), 35, 'orange', 1200
                    ));
                }
                this.isActive = false;
                break;
            }

            case 'impact': {
                enemy.takeDamage(dmg, this.owner);
                this._popText(enemy, dmg, '#ff3333');

                // Knockback: retrocede no caminho
                if (typeof enemy.pathIndex !== 'undefined') {
                    enemy.pathIndex = Math.max(0, enemy.pathIndex - 2);
                }
                // Stun breve
                enemy.isStunned = true;
                enemy.stunEndTime = Date.now() + (this.config.impactKnockbackDuration || 300);

                // Núcleo Adaptativo: 33% de confundir
                if (Math.random() < 0.33 && !enemy.isConfused) {
                    if (typeof enemy.applyDisorient === 'function') {
                        enemy.applyDisorient(3000);
                    } else {
                        enemy.applyStun(3000);
                    }
                    if (this.gameManager.effects) {
                        this.gameManager.effects.push(new this.gameManager.ConfuseEffect(
                            enemy.getCenterX(), enemy.getCenterY(), 3000, 'cyan'
                        ));
                        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                            enemy.getCenterX(), enemy.getCenterY() - 30,
                            '😵 CONFUSO!', '#00ffff', 800
                        ));
                    }
                }

                // Onda de choque visual
                if (this.gameManager.effects && this.gameManager.USAgentShockwaveEffect) {
                    this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                        this.x, this.y, 70, 450
                    ));
                }
                this.isActive = false;
                break;
            }

            case 'phantom': {
                enemy.takeDamage(dmg, this.owner);
                this._popText(enemy, dmg, '#cc00ff');
                if (this.gameManager.effects && this.gameManager.BamfEffect) {
                    this.gameManager.effects.push(new this.gameManager.BamfEffect(
                        this.x, this.y, 'purple', 400
                    ));
                }
                this.isActive = false;
                break;
            }
        }
    }

    _doElasticJump(enemies) {
        if (this.elasticJumpsLeft <= 0) {
            this.isActive = false;
            return;
        }

        const lastX = this.elasticLastTarget ? this.elasticLastTarget.getCenterX() : this.x;
        const lastY = this.elasticLastTarget ? this.elasticLastTarget.getCenterY() : this.y;
        const jumpRange = this.config.elasticJumpRange || 120;
        const dmg = (this.config.spikeDamage && this.config.spikeDamage.elastic) || 10;

        let nextTarget = null;
        let minDist = jumpRange;

        for (const enemy of enemies) {
            if (enemy === this.elasticLastTarget || enemy.hp <= 0) continue;
            const dist = Math.hypot(lastX - enemy.getCenterX(), lastY - enemy.getCenterY());
            if (dist < minDist) {
                minDist = dist;
                nextTarget = enemy;
            }
        }

        if (nextTarget) {
            // Laser visual do salto
            if (this.gameManager.effects && this.gameManager.LaserEffect) {
                this.gameManager.effects.push(new this.gameManager.LaserEffect(
                    lastX, lastY,
                    nextTarget.getCenterX(), nextTarget.getCenterY(),
                    5, 'rgba(0, 210, 255, 0.9)', 0.25
                ));
            }
            nextTarget.takeDamage(dmg, this.owner);
            this._popText(nextTarget, dmg, '#00ccff');
            this.x = nextTarget.getCenterX();
            this.y = nextTarget.getCenterY();
            this.elasticLastTarget = nextTarget;
            this.elasticJumpsLeft--;
        } else {
            // Sem alvo próximo, termina
            this.isActive = false;
        }

        if (this.elasticJumpsLeft <= 0) {
            this.isActive = false;
        }
    }

    _popText(enemy, dmg, color) {
        if (this.gameManager.effects && this.gameManager.TextPopEffect) {
            this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                enemy.getCenterX(),
                enemy.getCenterY() - 22,
                `${Math.round(dmg)}`,
                color,
                600
            ));
        }
    }

    // ============================================================
    // HerbieSpikeTrap — VISUAL COMPLETO REFATORADO
    // ============================================================

draw(ctx) {
        if (!this.isActive) return;

        const now        = Date.now();
        const age        = now - this.spawnTime;
        const lifePercent = age / this.lifetime;
        const M          = this.sizeMultiplier || 1.55; // ← tamanho maior

        // Spawn animation (primeiros 300ms)
        const spawnProgress = Math.min(age / 300, 1);
        const isSpawning    = age < 300;

        ctx.save();
        ctx.translate(this.x, this.y);

        // ── RASTRO DE PERSEGUIÇÃO (todos os tipos exceto fantasma) ──
        if (this.isChasing && this.spikeType !== 'phantom') {
            const trailColors = {
                standard:     '#88ccff',
                serrated:     '#4488ff',
                heavy:        '#6688ff',
                elastic:      '#00eeff',
                incandescent: '#ff6600',
                impact:       '#ff4400',
            };
            const tc = trailColors[this.spikeType] || '#88ccff';
            const trailAlpha = 0.25 + Math.sin(age / 100) * 0.12;
            ctx.save();
            ctx.globalAlpha = trailAlpha;
            const trailGrad = ctx.createRadialGradient(0, 9 * M, 0, 0, 9 * M, 13 * M);
            trailGrad.addColorStop(0, tc + 'cc');
            trailGrad.addColorStop(1, tc + '00');
            ctx.fillStyle = trailGrad;
            ctx.beginPath();
            ctx.ellipse(0, 9 * M, 5 * M, 11 * M, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        switch (this.spikeType) {

            // ══════════════════════════════════════════════════════════
            // 🔩 ESPINHO PADRÃO
            // ══════════════════════════════════════════════════════════
            case 'standard': {
                const alpha  = Math.max(0.3, 1 - lifePercent * 0.5);
                const pulse  = 1 + Math.sin(this.pulsePhase + age / 300) * 0.12;
                const h      = 18 * M * pulse * (isSpawning ? spawnProgress : 1);
                const hw     = 5 * M; // meia-largura da base

                ctx.globalAlpha = alpha;
                this._drawTechCircle(ctx, 14 * M, '#00ccff', age, 0.35 * alpha);

                const bodyGrad = ctx.createLinearGradient(-hw, h, hw, -h);
                bodyGrad.addColorStop(0, '#888');
                bodyGrad.addColorStop(0.5, '#dde');
                bodyGrad.addColorStop(1, '#aaccff');
                ctx.fillStyle   = bodyGrad;
                ctx.shadowColor = '#88ccff';
                ctx.shadowBlur  = 10;
                ctx.beginPath();
                ctx.moveTo(0, -h);
                ctx.lineTo(-hw, h * 0.3);
                ctx.lineTo(hw, h * 0.3);
                ctx.closePath();
                ctx.fill();

                // Linha de energia pulsante
                const lineAlpha = 0.5 + Math.sin(age / 150) * 0.4;
                ctx.strokeStyle = `rgba(140, 220, 255, ${lineAlpha})`;
                ctx.lineWidth   = 1.5 * M;
                ctx.shadowColor = '#00ccff';
                ctx.shadowBlur  = 7;
                ctx.beginPath();
                ctx.moveTo(0, h * 0.2);
                ctx.lineTo(0, -h * 0.7);
                ctx.stroke();

                // Brilho na ponta
                ctx.fillStyle  = `rgba(200, 240, 255, ${0.9 * alpha})`;
                ctx.shadowBlur = 14;
                ctx.beginPath();
                ctx.arc(0, -h, 3 * M, 0, Math.PI * 2);
                ctx.fill();

                ctx.shadowBlur = 0;
                break;
            }

            // ══════════════════════════════════════════════════════════
            // ⚙️ ESPINHO SERRADO
            // ══════════════════════════════════════════════════════════
            case 'serrated': {
                const alpha   = Math.max(0.3, 1 - lifePercent * 0.5);
                const vibrate = this.serratedActive ? Math.sin(age / 40) * 2 : 0;
                const h       = 16 * M * (isSpawning ? spawnProgress : 1);
                const bw      = 4 * M; // meia-largura do corpo
                const bladeW  = 10 * M;

                ctx.globalAlpha = alpha;
                ctx.translate(vibrate, 0);
                this._drawTechCircle(ctx, 16 * M, '#0044ff', age, 0.35 * alpha);

                // Corpo escuro
                ctx.fillStyle   = '#1a1a2e';
                ctx.shadowColor = '#0055ff';
                ctx.shadowBlur  = 12;
                ctx.beginPath();
                ctx.moveTo(0, -h);
                ctx.lineTo(-bw, h * 0.2);
                ctx.lineTo(bw, h * 0.2);
                ctx.closePath();
                ctx.fill();

                // Lâminas serrilhadas (4 pares)
                ctx.strokeStyle = '#4488ff';
                ctx.lineWidth   = 1.5 * M;
                ctx.shadowColor = '#0055ff';
                ctx.shadowBlur  = 9;
                for (let i = 0; i < 4; i++) {
                    const yPos = -h * 0.8 + i * (h * 0.42);
                    ctx.beginPath();
                    ctx.moveTo(-bw, yPos);
                    ctx.lineTo(-bladeW, yPos - 4 * M);
                    ctx.lineTo(-bw, yPos + 3 * M);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(bw, yPos);
                    ctx.lineTo(bladeW, yPos - 4 * M);
                    ctx.lineTo(bw, yPos + 3 * M);
                    ctx.stroke();
                }

                // Arestas brilhando
                const elecAlpha = 0.6 + Math.sin(age / 80) * 0.4;
                ctx.strokeStyle = `rgba(100, 150, 255, ${elecAlpha})`;
                ctx.lineWidth   = 2 * M;
                ctx.shadowBlur  = 16;
                ctx.beginPath();
                ctx.moveTo(-bw, h * 0.2);
                ctx.lineTo(0, -h);
                ctx.lineTo(bw, h * 0.2);
                ctx.stroke();

                ctx.shadowBlur = 0;
                break;
            }

            // ══════════════════════════════════════════════════════════
            // 🔷 ESPINHO PESADO
            // ══════════════════════════════════════════════════════════
            case 'heavy': {
                const alpha = Math.max(0.3, 1 - lifePercent * 0.45);
                const h     = 22 * M * (isSpawning ? spawnProgress : 1);
                const w     = 10 * M;

                ctx.globalAlpha = alpha;
                this._drawTechCircle(ctx, 20 * M, '#4444ff', age, 0.4 * alpha);

                // Pilar metal escuro
                const pillarGrad = ctx.createLinearGradient(-w, 0, w, 0);
                pillarGrad.addColorStop(0, '#111122');
                pillarGrad.addColorStop(0.4, '#223355');
                pillarGrad.addColorStop(1, '#111122');
                ctx.fillStyle   = pillarGrad;
                ctx.shadowColor = '#4455ff';
                ctx.shadowBlur  = 14;
                ctx.fillRect(-w / 2, -h, w, h * 1.1);

                // Ponta afiada
                ctx.fillStyle = '#aabbff';
                ctx.shadowBlur = 16;
                ctx.beginPath();
                ctx.moveTo(0, -h - 8 * M);
                ctx.lineTo(-w / 2, -h);
                ctx.lineTo(w / 2, -h);
                ctx.closePath();
                ctx.fill();

                // Anéis de energia subindo
                for (let r = 0; r < 3; r++) {
                    const ringOffset = ((age / 600 + r * 0.33) % 1);
                    const ry         = h * 0.1 - ringOffset * h * 1.1;
                    const ringAlpha  = ringOffset < 0.8 ? 0.7 - ringOffset * 0.5 : 0;
                    if (ringAlpha <= 0) continue;
                    ctx.strokeStyle = `rgba(100, 160, 255, ${ringAlpha * alpha})`;
                    ctx.lineWidth   = 2 * M;
                    ctx.shadowColor = '#4466ff';
                    ctx.shadowBlur  = 9;
                    ctx.beginPath();
                    ctx.ellipse(0, ry, w * 0.6, 3 * M, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }

                // Burst flash quando o pesado "arremessa" (heavyBurstTimer perto de 0)
                if (this.heavyBurstTimer !== undefined && this.heavyBurstTimer < 150) {
                    ctx.globalAlpha = (1 - this.heavyBurstTimer / 150) * 0.7 * alpha;
                    ctx.fillStyle   = '#aaddff';
                    ctx.shadowColor = '#ffffff';
                    ctx.shadowBlur  = 25;
                    ctx.beginPath();
                    ctx.arc(0, -h / 2, w * 0.9, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.globalAlpha = alpha;
                }

                ctx.shadowBlur = 0;
                break;
            }

            // ══════════════════════════════════════════════════════════
            // 💠 ESPINHO ELÁSTICO
            // ══════════════════════════════════════════════════════════
            case 'elastic': {
                const alpha  = Math.max(0.3, 1 - lifePercent * 0.5);
                const wobble = Math.sin(age / 200) * 3 * M;
                const h      = 17 * M * (isSpawning ? spawnProgress : 1);
                const bw     = 4 * M;

                ctx.globalAlpha = alpha;
                this._drawTechCircle(ctx, 14 * M, '#00ccff', age, 0.3 * alpha);

                // Corpo elástico — bezier torcido
                const elasticGrad = ctx.createLinearGradient(-bw + wobble, h, bw - wobble, -h);
                elasticGrad.addColorStop(0, 'rgba(100, 200, 255, 0.3)');
                elasticGrad.addColorStop(0.5, 'rgba(180, 240, 255, 0.85)');
                elasticGrad.addColorStop(1, 'rgba(220, 255, 255, 0.5)');
                ctx.fillStyle   = elasticGrad;
                ctx.shadowColor = '#00ccff';
                ctx.shadowBlur  = 14;
                ctx.beginPath();
                ctx.moveTo(wobble, -h);
                ctx.bezierCurveTo(6 * M + wobble, -h * 0.5, -6 * M - wobble, h * 0.1, -bw, h * 0.3);
                ctx.lineTo(bw, h * 0.3);
                ctx.bezierCurveTo(-6 * M + wobble, h * 0.1, 6 * M - wobble, -h * 0.5, wobble, -h);
                ctx.closePath();
                ctx.fill();

                // Linhas internas de esticamento
                ctx.strokeStyle = `rgba(180, 240, 255, 0.7)`;
                ctx.lineWidth   = 1 * M;
                ctx.shadowBlur  = 7;
                for (let i = -1; i <= 1; i++) {
                    ctx.beginPath();
                    ctx.moveTo(i * 2 * M + wobble * 0.3, -h * 0.9);
                    ctx.lineTo(i * 1.5 * M - wobble * 0.3, h * 0.2);
                    ctx.stroke();
                }

                ctx.shadowBlur = 0;
                break;
            }

            // ══════════════════════════════════════════════════════════
            // 🔶 ESPINHO INCANDESCENTE
            // ══════════════════════════════════════════════════════════
            case 'incandescent': {
                const alpha   = Math.max(0.3, 1 - lifePercent * 0.45);
                const h       = 18 * M * (isSpawning ? spawnProgress : 1);
                const hw      = 5 * M;
                const flicker = 0.8 + Math.random() * 0.2;

                ctx.globalAlpha = alpha;

                // Halo de calor no chão
                const heatGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 18 * M);
                heatGrad.addColorStop(0, `rgba(255, 100, 0, ${0.4 * flicker})`);
                heatGrad.addColorStop(1, 'rgba(255, 50, 0, 0)');
                ctx.fillStyle = heatGrad;
                ctx.beginPath();
                ctx.arc(0, 0, 18 * M, 0, Math.PI * 2);
                ctx.fill();

                // Corpo negro
                ctx.fillStyle   = '#111';
                ctx.shadowColor = '#ff4400';
                ctx.shadowBlur  = 16;
                ctx.beginPath();
                ctx.moveTo(0, -h);
                ctx.lineTo(-hw, h * 0.2);
                ctx.lineTo(hw, h * 0.2);
                ctx.closePath();
                ctx.fill();

                // Fissuras com lava
                ctx.strokeStyle = `rgba(255, ${100 + Math.random() * 80}, 0, ${0.9 * flicker})`;
                ctx.lineWidth   = 1.5 * M;
                ctx.shadowColor = '#ff6600';
                ctx.shadowBlur  = 11;
                ctx.beginPath();
                ctx.moveTo(0, h * 0.15);
                ctx.lineTo(-1 * M, -h * 0.2);
                ctx.lineTo(1 * M, -h * 0.5);
                ctx.lineTo(-1 * M, -h * 0.75);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(-3 * M, -h * 0.3);
                ctx.lineTo(-5 * M, -h * 0.5);
                ctx.moveTo(3 * M, -h * 0.4);
                ctx.lineTo(5 * M, -h * 0.6);
                ctx.stroke();

                // Chama na ponta
                if (Math.random() < 0.6) {
                    const flameH = (5 + Math.random() * 5) * M;
                    ctx.fillStyle  = `rgba(255, ${150 + Math.random() * 100}, 0, 0.8)`;
                    ctx.shadowBlur = 14;
                    ctx.beginPath();
                    ctx.arc(0, -h - flameH * 0.5, 3 * M, 0, Math.PI * 2);
                    ctx.fill();
                }

                ctx.shadowBlur = 0;
                break;
            }

            // ══════════════════════════════════════════════════════════
            // 🟥 ESPINHO DE IMPACTO
            // ══════════════════════════════════════════════════════════
            case 'impact': {
                const alpha = Math.max(0.3, 1 - lifePercent * 0.45);
                const h     = 20 * M * (isSpawning ? spawnProgress : 1);
                const w     = 12 * M;
                const pulse = 1 + Math.sin(age / 250) * 0.08;

                ctx.globalAlpha = alpha;
                this._drawTechCircle(ctx, 18 * M, '#ff3333', age, 0.3 * alpha);

                // Corpo rochoso irregular
                ctx.fillStyle   = '#3a2a1a';
                ctx.shadowColor = '#ff4400';
                ctx.shadowBlur  = 12;
                ctx.beginPath();
                ctx.moveTo(0, -h * pulse);
                ctx.lineTo(w * 0.6, -h * 0.5);
                ctx.lineTo(w * 0.8, h * 0.1);
                ctx.lineTo(w * 0.3, h * 0.3);
                ctx.lineTo(-w * 0.3, h * 0.3);
                ctx.lineTo(-w * 0.8, h * 0.1);
                ctx.lineTo(-w * 0.6, -h * 0.5);
                ctx.closePath();
                ctx.fill();

                // Textura de pedra
                ctx.strokeStyle = '#5a3a2a';
                ctx.lineWidth   = 1;
                ctx.shadowBlur  = 0;
                ctx.beginPath();
                ctx.moveTo(-w * 0.3, -h * 0.2);
                ctx.lineTo(w * 0.2, -h * 0.5);
                ctx.moveTo(w * 0.1, h * 0.1);
                ctx.lineTo(-w * 0.4, -h * 0.1);
                ctx.stroke();

                // Energia azul nas rachaduras
                const energyAlpha = 0.5 + Math.sin(age / 180) * 0.4;
                ctx.strokeStyle   = `rgba(80, 180, 255, ${energyAlpha * alpha})`;
                ctx.lineWidth     = 2 * M;
                ctx.shadowColor   = '#4488ff';
                ctx.shadowBlur    = 11;
                ctx.beginPath();
                ctx.moveTo(-w * 0.2, -h * 0.7);
                ctx.lineTo(w * 0.1, -h * 0.3);
                ctx.lineTo(-w * 0.1, h * 0.1);
                ctx.stroke();

                ctx.shadowBlur = 0;
                break;
            }

            // ══════════════════════════════════════════════════════════
            // 🟣 ESPINHO FANTASMA
            // ══════════════════════════════════════════════════════════
            case 'phantom': {
                const baseAlpha = 0.06 + Math.sin(age / 800) * 0.03;
                const h         = 16 * M;
                const hw        = 5 * M;

                ctx.globalAlpha = baseAlpha;

                // Corpo cristal de força quase invisível
                const phantomGrad = ctx.createLinearGradient(-hw, h, hw, -h);
                phantomGrad.addColorStop(0, 'rgba(180, 220, 255, 0.1)');
                phantomGrad.addColorStop(0.5, 'rgba(220, 240, 255, 0.3)');
                phantomGrad.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
                ctx.fillStyle = phantomGrad;
                ctx.beginPath();
                ctx.moveTo(0, -h);
                ctx.lineTo(-hw, h * 0.2);
                ctx.lineTo(hw, h * 0.2);
                ctx.closePath();
                ctx.fill();

                // Hexágono sutil pulsando
                const hexAlpha = Math.abs(Math.sin(age / 1200)) * 0.12;
                ctx.strokeStyle = `rgba(200, 230, 255, ${hexAlpha})`;
                ctx.lineWidth   = 1;
                ctx.globalAlpha = hexAlpha;
                this._drawHexPattern(ctx, 12 * M);

                // Rastro MUITO sutil quando perseguindo
                if (this.isChasing) {
                    ctx.globalAlpha = 0.04 + Math.sin(age / 150) * 0.02;
                    ctx.strokeStyle = 'rgba(200, 220, 255, 0.3)';
                    ctx.lineWidth   = 1;
                    ctx.beginPath();
                    ctx.ellipse(0, 9 * M, 4 * M, 9 * M, 0, 0, Math.PI * 2);
                    ctx.stroke();
                }

                ctx.shadowBlur = 0;
                break;
            }
        }

        ctx.restore();
    }

    // ── HELPERS ──────────────────────────────────────────────────────

    _drawTechCircle(ctx, radius, color, age, alpha) {
        ctx.save();
        ctx.globalAlpha = alpha;

        const ringGrad = ctx.createRadialGradient(0, 0, radius * 0.6, 0, 0, radius);
        ringGrad.addColorStop(0, color + '44');
        ringGrad.addColorStop(0.7, color + '33');
        ringGrad.addColorStop(1, color + '00');
        ctx.fillStyle = ringGrad;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(age / 3000);

        ctx.strokeStyle = color + '88';
        ctx.lineWidth   = 0.8;
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * radius * 0.3, Math.sin(a) * radius * 0.3);
            ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
            ctx.stroke();
        }

        ctx.strokeStyle = color + 'aa';
        ctx.lineWidth   = 1;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a  = (i / 6) * Math.PI * 2;
            const px = Math.cos(a) * radius * 0.55;
            const py = Math.sin(a) * radius * 0.55;
            i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        ctx.restore();
    }

    _drawHexPattern(ctx, size) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a  = (i / 6) * Math.PI * 2;
            const px = Math.cos(a) * size;
            const py = Math.sin(a) * size;
            i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a  = (i / 6) * Math.PI * 2;
            const px = Math.cos(a) * size * 0.5;
            const py = Math.sin(a) * size * 0.5;
            i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
    }

    // ════════════════════════════════════════════════════════════════
    // HELPERS VISUAIS
    // ════════════════════════════════════════════════════════════════

    /** Círculo tecnológico no chão com linhas hexagonais girando */
    _drawTechCircle(ctx, radius, color, age, alpha) {
        ctx.save();
        ctx.globalAlpha = alpha;

        // Anel base
        const ringGrad = ctx.createRadialGradient(0, 0, radius * 0.6, 0, 0, radius);
        ringGrad.addColorStop(0, color + '44');
        ringGrad.addColorStop(0.7, color + '33');
        ringGrad.addColorStop(1, color + '00');
        ctx.fillStyle = ringGrad;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();

        // Rotação lenta
        ctx.rotate(age / 3000);

        // 6 linhas radiais tecnológicas (hexágono)
        ctx.strokeStyle = color + '88';
        ctx.lineWidth = 0.8;
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * radius * 0.3, Math.sin(a) * radius * 0.3);
            ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
            ctx.stroke();
        }

        // Hexágono interno
        ctx.strokeStyle = color + 'aa';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const px = Math.cos(a) * radius * 0.55;
            const py = Math.sin(a) * radius * 0.55;
            i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        ctx.restore();
    }

    /** Padrão hexagonal sutil para o espinho fantasma */
    _drawHexPattern(ctx, size) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const px = Math.cos(a) * size;
            const py = Math.sin(a) * size;
            i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();

        // Mini hexágono interno
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const px = Math.cos(a) * size * 0.5;
            const py = Math.sin(a) * size * 0.5;
            i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
    }
}

// ═══════════════════════════════════════════════════════════════
// ⚗️ TUBO DE ENSAIO DO HERBIE — Visual completo
// ═══════════════════════════════════════════════════════════════
export class HerbieFlaskProjectile {
    constructor(x, y, targetChampion, isHeal, owner, gameManager, flaskIndex = 0) {
        this.x = x;
        this.y = y;
        this.targetChampion = targetChampion;
        this.isHeal = isHeal;
        this.owner = owner;
        this.gameManager = gameManager;
        this.flaskIndex = flaskIndex; // 0, 1, 2 → cor diferente
        this.type = 'herbieFlask';
        this.isExpired = false;
        this.radius = 9;

        // Cor por índice: verde, azul-elétrico, laranja
        this.flaskColors = [
            { liquid: '#44ff88', trail: '#22cc66', glow: '#00ff66' },
            { liquid: '#44bbff', trail: '#2299ee', glow: '#00ccff' },
            { liquid: '#ffaa22', trail: '#ee8800', glow: '#ffcc00' },
        ];
        this.colors = this.flaskColors[flaskIndex % 3];

        // Arco alto de lançamento
        const speed = 200;
        const dx = targetChampion.getCenterX() - x;
        const dy = targetChampion.getCenterY() - y;
        const dist = Math.hypot(dx, dy) || 1;
        // Vx direto ao alvo, Vy com arco para cima
        this.vx = (dx / dist) * speed;
        this.vy = (dy / dist) * speed - 120; // arco para cima
        this.gravity = 180; // puxa o frasco para baixo

        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = 4 + Math.random() * 4;
        this.trail = [];
        this.chemParticles = []; // partículas químicas no ar

        // Braço mecânico aberto no início
        this.armExtended = true;
        this.armTimer = 0;
    }

    update(deltaTime) {
        if (this.isExpired) return false;
        const dt = deltaTime / 1000;

        // Fechar braço mecânico após 300ms
        this.armTimer += deltaTime;

        // Física de arco
        this.vy += this.gravity * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.rotation += this.rotationSpeed * dt;

        // Trilha química
        this.trail.push({ x: this.x, y: this.y, life: 1.0 });
        for (const p of this.trail) p.life -= dt * 4.5;
        this.trail = this.trail.filter(p => p.life > 0);

        // Partículas químicas flutuantes
        if (Math.random() < 0.4) {
            this.chemParticles.push({
                x: this.x + (Math.random() - 0.5) * 8,
                y: this.y + (Math.random() - 0.5) * 8,
                vx: (Math.random() - 0.5) * 30,
                vy: -20 - Math.random() * 20,
                life: 1.0,
                size: 1.5 + Math.random() * 2
            });
        }
        for (const p of this.chemParticles) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt * 3;
        }
        this.chemParticles = this.chemParticles.filter(p => p.life > 0);

        // Rastreamento suave ao alvo
        if (this.targetChampion && this.targetChampion.hp > 0) {
            const tx = this.targetChampion.getCenterX();
            const ty = this.targetChampion.getCenterY();
            const ddx = tx - this.x;
            const ddy = ty - this.y;
            const d = Math.hypot(ddx, ddy);
            if (d < 12) { this._onHit(); return false; }
        } else {
            this.isExpired = true;
            return false;
        }
        return true;
    }

    _onHit() {
        const target = this.targetChampion;
        if (!target) return;

        const isFullHp = target.hp >= target.maxHp;

        // ── EXPLOSÃO DE FRAGMENTOS HEXAGONAIS ──────────────────
        // Simula o vidro digital se dissolvendo
        this.gameManager.effects.push(new this.gameManager.HerbieFlaskImpactEffect(
            target.getCenterX(), target.getCenterY(),
            isFullHp ? 'buff' : 'heal',
            this.colors
        ));

        if (!isFullHp) {
            // ── CURA: névoa verde-esmeralda ──────────────────
            const healAmt = 20;
            target.hp = Math.min(target.maxHp, target.hp + healAmt);
            this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                target.getCenterX(), target.getCenterY() - 30,
                `⚗️ +${healAmt} HP`, '#44ff88', 1200
            ));
        } else {
            // ── BUFF: anéis laranja-dourados ──────────────────
            target.damageBoostBuff = (target.damageBoostBuff || 0) + 0.20;
            setTimeout(() => {
                if (target) target.damageBoostBuff = Math.max(0, (target.damageBoostBuff || 0) - 0.20);
            }, 8000);
            this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                target.getCenterX(), target.getCenterY() - 30,
                '⚗️ OVERDRIVE +20%', '#ffaa22', 1400
            ));
        }

        this.isExpired = true;
    }

    draw(ctx) {
        if (this.isExpired) return;
        const col = this.colors;

        // ── Partículas químicas no ar ──
        for (const p of this.chemParticles) {
            ctx.save();
            ctx.globalAlpha = p.life * 0.75;
            ctx.shadowBlur = 4;
            ctx.shadowColor = col.glow;
            ctx.fillStyle = col.liquid;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // ── Trilha ──
        for (const p of this.trail) {
            ctx.save();
            ctx.globalAlpha = p.life * 0.35;
            ctx.fillStyle = col.trail;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4 * p.life, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // ── Frasco giratório ──
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);

        const w = 8, h = 18;
        ctx.shadowBlur = 14;
        ctx.shadowColor = col.glow;

        // Corpo do tubo
        ctx.fillStyle = col.liquid;
        ctx.strokeStyle = 'rgba(220,245,255,0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2 + 5, w, h - 5, [0, 0, 5, 5]);
        ctx.fill();
        ctx.stroke();

        // Líquido em redemoinho (mini círculo interno)
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#ffffff';
        const swirl = Date.now() / 200;
        ctx.beginPath();
        ctx.arc(Math.sin(swirl) * 2, Math.cos(swirl) * 2 + 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Boca do tubo (vidro)
        ctx.fillStyle = 'rgba(195, 230, 255, 0.92)';
        ctx.strokeStyle = 'rgba(140,200,240,0.8)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.rect(-w / 2 - 1, -h / 2, w + 2, 6);
        ctx.fill();
        ctx.stroke();

        // Descargas elétricas dentro do vidro
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 0.8;
        const t = Date.now() / 150;
        for (let i = 0; i < 2; i++) {
            ctx.beginPath();
            ctx.moveTo(-2 + Math.sin(t + i * 2) * 2, -4 + i * 5);
            ctx.lineTo(2 + Math.sin(t + i * 2 + 1) * 2, -4 + i * 5 + 3);
            ctx.stroke();
        }

        // Bolhinhas
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(
                Math.sin(Date.now() / 300 + i * 2.1) * 2,
                i * 4 - 3,
                1.2 + i * 0.4, 0, Math.PI * 2
            );
            ctx.fill();
        }

        ctx.restore();
    }
}

// ═══════════════════════════════════════════════════════════════
// ✨ EFEITO DE IMPACTO DO FRASCO — fragmentos hexagonais digitais
// ═══════════════════════════════════════════════════════════════
export class HerbieFlaskImpactEffect {
    constructor(x, y, mode, colors) {
        this.x = x;
        this.y = y;
        this.mode = mode; // 'heal' ou 'buff'
        this.colors = colors;
        this.duration = mode === 'heal' ? 1800 : 2200;
        this.elapsed = 0;
        this.isExpired = false;
        this.type = 'herbieFlaskImpact';

        // Fragmentos hexagonais
        this.hexFragments = [];
        for (let i = 0; i < 18; i++) {
            const angle = (i / 18) * Math.PI * 2 + Math.random() * 0.3;
            const speed = 40 + Math.random() * 80;
            this.hexFragments.push({
                x: 0, y: 0,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 4 + Math.random() * 6,
                rotation: Math.random() * Math.PI,
                rotSpeed: (Math.random() - 0.5) * 5,
                life: 1.0,
                delay: Math.random() * 200
            });
        }

        // Filamentos de cura (apenas modo heal)
        this.filaments = [];
        if (mode === 'heal') {
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2;
                this.filaments.push({
                    angle, length: 0, maxLength: 25 + Math.random() * 20, life: 1.0
                });
            }
        }

        // Anéis de buff (apenas modo buff)
        this.rings = [];
        if (mode === 'buff') {
            for (let i = 0; i < 3; i++) {
                this.rings.push({ radius: 8 + i * 12, alpha: 1.0, delay: i * 150 });
            }
        }

        // Partículas de névoa
        this.mist = [];
        for (let i = 0; i < 25; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 30 + Math.random() * 60;
            this.mist.push({
                x: 0, y: 0,
                vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 20,
                size: 5 + Math.random() * 8,
                life: 0.8 + Math.random() * 0.2,
                delay: Math.random() * 300
            });
        }
    }

    update(deltaTime) {
        this.elapsed += deltaTime;
        if (this.elapsed >= this.duration) { this.isExpired = true; return false; }
        const dt = deltaTime / 1000;

        for (const h of this.hexFragments) {
            if (this.elapsed < h.delay) continue;
            h.x += h.vx * dt;
            h.y += h.vy * dt;
            h.vx *= 0.93;
            h.vy *= 0.93;
            h.rotation += h.rotSpeed * dt;
            h.life -= dt * 1.2;
        }
        for (const f of this.filaments) {
            if (this.mode === 'heal') f.length = Math.min(f.maxLength, f.length + dt * 80);
            f.life -= dt * 0.6;
        }
        for (const p of this.mist) {
            if (this.elapsed < p.delay) continue;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 5 * dt; // leve gravidade
            p.life -= dt * 0.9;
        }
        return true;
    }

    getProgress() { return this.elapsed / this.duration; }

    draw(ctx) {
        const progress = this.getProgress();
        const col = this.colors;
        const mainColor = this.mode === 'heal' ? '#44ff88' : '#ffaa22';
        const glowColor = this.mode === 'heal' ? '#00ff66' : '#ffcc00';

        ctx.save();
        ctx.translate(this.x, this.y);

        // ── Névoa colorida expandindo ──
        for (const p of this.mist) {
            if (this.elapsed < p.delay) continue;
            const a = p.life * (1 - progress) * 0.45;
            if (a <= 0) continue;
            ctx.save();
            ctx.globalAlpha = a;
            const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
            grad.addColorStop(0, mainColor);
            grad.addColorStop(1, 'transparent');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // ── Fragmentos hexagonais digitais ──
        for (const h of this.hexFragments) {
            if (this.elapsed < h.delay || h.life <= 0) continue;
            ctx.save();
            ctx.translate(h.x, h.y);
            ctx.rotate(h.rotation);
            ctx.globalAlpha = h.life * 0.8;
            ctx.shadowBlur = 6;
            ctx.shadowColor = glowColor;
            ctx.strokeStyle = mainColor;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                const px = Math.cos(a) * h.size;
                const py = Math.sin(a) * h.size;
                i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
        }

        // ── MODO CURA: filamentos verdes entrando no corpo ──
        if (this.mode === 'heal') {
            for (const f of this.filaments) {
                if (f.life <= 0) continue;
                ctx.save();
                ctx.rotate(f.angle);
                ctx.globalAlpha = f.life * 0.85;
                ctx.shadowBlur = 8;
                ctx.shadowColor = '#00ff88';
                ctx.strokeStyle = '#44ff88';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(0, -f.length);
                ctx.stroke();
                // Ponta pulsante
                ctx.fillStyle = '#88ffaa';
                ctx.beginPath();
                ctx.arc(0, -f.length, 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Partículas subindo do chão
            const t = this.elapsed / 1000;
            for (let i = 0; i < 6; i++) {
                const bx = Math.sin(t * 2 + i * 1.1) * 18;
                const by = -20 - Math.sin(t * 3 + i) * 15 - progress * 25;
                const a = (1 - progress) * 0.6;
                if (a <= 0) continue;
                ctx.save();
                ctx.globalAlpha = a;
                ctx.fillStyle = '#55ff99';
                ctx.shadowBlur = 5;
                ctx.shadowColor = '#00ff66';
                ctx.beginPath();
                ctx.arc(bx, by, 2 + Math.sin(t + i) * 1, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Onda de energia do peito
            if (progress < 0.4) {
                const waveR = progress * 50;
                const waveA = (0.4 - progress) * 1.5;
                ctx.save();
                ctx.globalAlpha = waveA;
                ctx.strokeStyle = '#44ff88';
                ctx.lineWidth = 2;
                ctx.shadowBlur = 10;
                ctx.shadowColor = '#00ff66';
                ctx.beginPath();
                ctx.arc(0, 0, waveR, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }
        }

        // ── MODO BUFF: anéis laranja orbitando ──
        if (this.mode === 'buff') {
            const t = this.elapsed / 1000;
            for (let ring = 0; ring < 3; ring++) {
                const delay = ring * 0.15;
                if (this.elapsed < delay * 1000) continue;
                const ringProgress = Math.min(1, (this.elapsed / 1000 - delay) / (this.duration / 1000 - delay));
                const r = 15 + ring * 14 + ringProgress * 10;
                const a = (1 - ringProgress) * 0.7;
                if (a <= 0) continue;
                ctx.save();
                ctx.rotate(t * (1.5 + ring * 0.5));
                ctx.globalAlpha = a;
                ctx.shadowBlur = 12;
                ctx.shadowColor = '#ffcc00';
                ctx.strokeStyle = '#ffaa22';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(0, 0, r, 0, Math.PI * 1.5); // arco de 270°
                ctx.stroke();
                // Ponta do arco com brilho
                ctx.fillStyle = '#ffdd55';
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 8;
                ctx.beginPath();
                ctx.arc(r, 0, 3, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Faíscas energéticas saindo
            for (let i = 0; i < 5; i++) {
                const a = (i / 5) * Math.PI * 2 + t * 2;
                const r = 20 + Math.sin(t * 4 + i) * 8;
                const px = Math.cos(a) * r;
                const py = Math.sin(a) * r;
                const fa = (1 - progress) * 0.8;
                if (fa <= 0) continue;
                ctx.save();
                ctx.globalAlpha = fa;
                ctx.fillStyle = '#ffcc44';
                ctx.shadowBlur = 6;
                ctx.shadowColor = '#ffaa00';
                ctx.beginPath();
                ctx.arc(px, py, 2.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }

        ctx.restore();
    }
}

// ═══════════════════════════════════════════════════════════════
// 🫥 ESPINHO INVISÍVEL DA SUE STORM — visual de força
// ═══════════════════════════════════════════════════════════════
export class SueSpikeComet {
    constructor(x, y, targetEnemy, baseDamage, owner, gameManager, cometIndex = 0) {
        this.x = x;
        this.y = y;
        this.targetEnemy = targetEnemy;
        this.baseDamage = baseDamage;
        this.owner = owner;
        this.gameManager = gameManager;
        this.cometIndex = cometIndex;
        this.type = 'sueSpikeComet';
        this.isExpired = false;
        this.radius = 11;

        this.baseSpeed = 320 + cometIndex * 40;
        this.currentSpeed = this.baseSpeed;
        this.distanceTraveled = 0;
        this.totalDamage = baseDamage;

        const dx = targetEnemy.getCenterX() - x;
        const dy = targetEnemy.getCenterY() - y;
        const dist = Math.hypot(dx, dy) || 1;
        this.vx = (dx / dist) * this.currentSpeed;
        this.vy = (dy / dist) * this.currentSpeed;

        // Fase de levitação
        this.phase = 'levitate'; // levitate → shoot
        this.levitateTimer = 0;
        this.levitateDuration = 300 + cometIndex * 120; // ms com delay por índice

        // Visual
        this.distortionTrail = []; // túnel de distorção invisível
        this.spinAngle = Math.random() * Math.PI * 2;

        // Posição original (para a levitação)
        this.originX = x;
        this.originY = y;
    }

    update(deltaTime) {
        if (this.isExpired) return false;
        const dt = deltaTime / 1000;

        this.spinAngle += dt * 4;

        // ── Fase de levitação ──
        if (this.phase === 'levitate') {
            this.levitateTimer += deltaTime;
            // Levita suavemente para cima
            this.y -= 20 * dt;
            if (this.levitateTimer >= this.levitateDuration) {
                this.phase = 'shoot';
            }
            return true;
        }

        // ── Fase de disparo ──
        this.distortionTrail.push({
            x: this.x, y: this.y,
            life: 1.0,
            size: 14 + Math.random() * 6
        });
        for (const p of this.distortionTrail) p.life -= dt * 7;
        this.distortionTrail = this.distortionTrail.filter(p => p.life > 0);

        const frameDist = this.currentSpeed * dt;
        this.distanceTraveled += frameDist;
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Quanto mais longe → mais rápido e mais dano
        const bonus = Math.min(this.distanceTraveled / 200, 2.5);
        this.currentSpeed = this.baseSpeed * (1 + bonus * 0.35);
        this.totalDamage  = this.baseDamage  * (1 + bonus * 0.5);

        if (this.targetEnemy && this.targetEnemy.hp > 0) {
            const tx = this.targetEnemy.getCenterX();
            const ty = this.targetEnemy.getCenterY();
            const ddx = tx - this.x;
            const ddy = ty - this.y;
            const d = Math.hypot(ddx, ddy);
            if (d < 15) { this._onHit(); return false; }
            this.vx = (ddx / d) * this.currentSpeed;
            this.vy = (ddy / d) * this.currentSpeed;
        } else {
            this.isExpired = true;
            return false;
        }
        if (this.distanceTraveled > 2500) { this.isExpired = true; return false; }
        return true;
    }

    _onHit() {
        const target = this.targetEnemy;
        if (!target) return;
        const finalDmg = Math.round(this.totalDamage);
        target.takeDamage(finalDmg, this.owner);

        // Impacto de força invisível — estouro silencioso com hexágonos transparentes
        this.gameManager.effects.push(new this.gameManager.SueSpikeImpactEffect(
            target.getCenterX(), target.getCenterY(), this.cometIndex
        ));

        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            target.getCenterX(),
            target.getCenterY() - 20 - this.cometIndex * 20,
            `🫥 -${finalDmg}`, 'rgba(180,230,255,0.9)', 1100
        ));

        this.isExpired = true;
    }

    draw(ctx) {
        if (this.isExpired) return;

        // ── Fase de levitação: espinho visível girando ──
        if (this.phase === 'levitate') {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.rotate(this.spinAngle);

            // Linhas de força transparentes ao redor
            ctx.strokeStyle = 'rgba(180, 220, 255, 0.3)';
            ctx.lineWidth = 1;
            for (let i = 0; i < 4; i++) {
                const a = (i / 4) * Math.PI * 2 + this.spinAngle * 0.5;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
                ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
                ctx.stroke();
            }

            // Espinho (losango pontudo)
            ctx.shadowBlur = 8;
            ctx.shadowColor = 'rgba(150,200,255,0.5)';
            ctx.strokeStyle = 'rgba(180,220,255,0.6)';
            ctx.fillStyle = 'rgba(120,180,255,0.25)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, -9);
            ctx.lineTo(4, 0);
            ctx.lineTo(0, 9);
            ctx.lineTo(-4, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.restore();
            return;
        }

        // ── Fase de disparo: túnel de distorção invisível ──
        for (const p of this.distortionTrail) {
            ctx.save();
            ctx.globalAlpha = p.life * 0.18;
            ctx.strokeStyle = 'rgba(200, 230, 255, 0.6)';
            ctx.lineWidth = p.size * p.life * 0.5;
            ctx.shadowBlur = 8;
            ctx.shadowColor = 'rgba(150,210,255,0.3)';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (1 - p.life * 0.3), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Núcleo quase invisível — só distorção de calor
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.spinAngle * 2);

        // Borda de refrção de luz (barely visible)
        ctx.globalAlpha = 0.22;
        ctx.strokeStyle = 'rgba(200, 235, 255, 0.8)';
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 15;
        ctx.shadowColor = 'rgba(180,220,255,0.5)';
        ctx.beginPath();
        ctx.moveTo(0, -this.radius);
        ctx.lineTo(this.radius * 0.6, 0);
        ctx.lineTo(0, this.radius);
        ctx.lineTo(-this.radius * 0.6, 0);
        ctx.closePath();
        ctx.stroke();

        ctx.restore();
    }
}

// ═══════════════════════════════════════════════════════════════
// 💨 EFEITO DE IMPACTO DO ESPINHO INVISÍVEL — campo de força
// ═══════════════════════════════════════════════════════════════
export class SueSpikeImpactEffect {
    constructor(x, y, index = 0) {
        this.x = x;
        this.y = y;
        this.index = index;
        this.duration = 900;
        this.elapsed = 0;
        this.isExpired = false;
        this.type = 'sueSpikeImpact';

        // Hexágonos de campo de força quebrando
        this.hexShards = [];
        for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
            const spd = 50 + Math.random() * 90;
            this.hexShards.push({
                x: 0, y: 0,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                size: 5 + Math.random() * 8,
                rotation: Math.random() * Math.PI,
                rotSpeed: (Math.random() - 0.5) * 6,
                life: 1.0
            });
        }
    }

    update(deltaTime) {
        this.elapsed += deltaTime;
        if (this.elapsed >= this.duration) { this.isExpired = true; return false; }
        const dt = deltaTime / 1000;
        for (const h of this.hexShards) {
            h.x += h.vx * dt;
            h.y += h.vy * dt;
            h.vx *= 0.88;
            h.vy *= 0.88;
            h.rotation += h.rotSpeed * dt;
            h.life -= dt * 1.8;
        }
        return true;
    }

    getProgress() { return this.elapsed / this.duration; }

    draw(ctx) {
        const progress = this.getProgress();
        ctx.save();
        ctx.translate(this.x, this.y);

        // Onda de força invisível expandindo
        const waveR = progress * 55;
        ctx.globalAlpha = (1 - progress) * 0.5;
        ctx.strokeStyle = 'rgba(180, 220, 255, 0.7)';
        ctx.lineWidth = 2;
        ctx.shadowBlur = 12;
        ctx.shadowColor = 'rgba(150,200,255,0.4)';
        ctx.beginPath();
        ctx.arc(0, 0, waveR, 0, Math.PI * 2);
        ctx.stroke();

        // Segunda onda menor
        const waveR2 = progress * 30;
        ctx.globalAlpha = (1 - progress) * 0.3;
        ctx.beginPath();
        ctx.arc(0, 0, waveR2, 0, Math.PI * 2);
        ctx.stroke();

        // Hexágonos transparentes quebrando
        for (const h of this.hexShards) {
            if (h.life <= 0) continue;
            ctx.save();
            ctx.translate(h.x, h.y);
            ctx.rotate(h.rotation);
            ctx.globalAlpha = h.life * 0.55;
            ctx.strokeStyle = 'rgba(190, 225, 255, 0.8)';
            ctx.lineWidth = 1.2;
            ctx.shadowBlur = 5;
            ctx.shadowColor = 'rgba(150,200,255,0.3)';
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                const px = Math.cos(a) * h.size;
                const py = Math.sin(a) * h.size;
                i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
        }

        // Contorno do campo de força se dissipando (vidro líquido)
        if (progress < 0.6) {
            const dissipate = progress / 0.6;
            ctx.globalAlpha = (1 - dissipate) * 0.35;
            ctx.strokeStyle = 'rgba(200, 235, 255, 0.6)';
            ctx.lineWidth = 3 * (1 - dissipate);
            ctx.shadowBlur = 15;
            ctx.shadowColor = 'rgba(180,220,255,0.5)';
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                const r = 18 + dissipate * 12;
                const px = Math.cos(a) * r;
                const py = Math.sin(a) * r;
                i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
        }

        ctx.restore();
    }
}


export class RepulsorImpactEffect extends Effect {
    constructor(x, y) {
        super('repulsorImpact', x, y, 400);
        this.maxRadius = 48;
        // Estilhaços de luz
        this.shards = Array.from({ length: 10 }, () => ({
            angle: Math.random() * Math.PI * 2,
            speed: 60 + Math.random() * 80,
            length: 8  + Math.random() * 14,
            alpha: 1,
        }));
    }
 
    draw(ctx) {
        const p = this.getProgress();       // 0 → 1
        const inv = 1 - p;
 
        ctx.save();
 
        // Flash circular azul-branco
        const flashRadius = this.maxRadius * (0.3 + p * 0.7);
        const flashGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, flashRadius);
        flashGrad.addColorStop(0,   `rgba(255,255,255,${inv * 0.9})`);
        flashGrad.addColorStop(0.35,`rgba(100,200,255,${inv * 0.7})`);
        flashGrad.addColorStop(1,   `rgba(0,80,200,0)`);
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, flashRadius, 0, Math.PI * 2);
        ctx.fill();
 
        // Anel de expansão
        ctx.strokeStyle = `rgba(0,180,255,${inv * 0.8})`;
        ctx.lineWidth = 2.5 * inv;
        ctx.shadowColor = '#00aaff';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(this.x, this.y, flashRadius * 0.9, 0, Math.PI * 2);
        ctx.stroke();
 
        // Estilhaços de luz tecnológica
        ctx.lineCap = 'round';
        for (const sh of this.shards) {
            const dist = sh.speed * p;
            const sx = this.x + Math.cos(sh.angle) * dist;
            const sy = this.y + Math.sin(sh.angle) * dist;
            const ex = sx + Math.cos(sh.angle) * sh.length * inv;
            const ey = sy + Math.sin(sh.angle) * sh.length * inv;
 
            ctx.strokeStyle = `rgba(180,230,255,${inv * 0.85})`;
            ctx.lineWidth = 1.5 * inv;
            ctx.shadowBlur = 6;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
        }
 
        ctx.restore();
    }
}
 
// ── Unibeam melhorado (carregamento + feixe + impacto) ───────
export class IronManUnibeamEffect extends Effect {
    constructor(startX, startY, endX, endY, angle) {
        super('unibeam', startX, startY, 900);
        this.endX   = endX;
        this.endY   = endY;
        this.angle  = angle;
        this.perpAngle = angle + Math.PI / 2;
        // Partículas laterais do feixe
        this.edgeParticles = Array.from({ length: 22 }, () => ({
            t:      Math.random(),                          // posição ao longo do beam (0-1)
            side:   Math.random() > 0.5 ? 1 : -1,
            offset: 18 + Math.random() * 28,
            speed:  40 + Math.random() * 60,
            alpha:  0.6 + Math.random() * 0.4,
        }));
        // Rachaduras de luz no impacto
        this.cracks = Array.from({ length: 8 }, () => ({
            angle: Math.random() * Math.PI * 2,
            len:   20 + Math.random() * 40,
            width: 1  + Math.random() * 2,
        }));
    }
 
    draw(ctx) {
        const p   = this.getProgress();  // 0→1
        const inv = 1 - p;
        const sx = this.x, sy = this.y;
        const ex = this.endX, ey = this.endY;
 
        ctx.save();
 
        // ── FASE 1: carregamento (p < 0.15) ─────────────────
        if (p < 0.15) {
            const chargeP = p / 0.15;
            // Pulso no reator arc (origem)
            const pulseR = 12 + chargeP * 20;
            const pulseGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, pulseR);
            pulseGrad.addColorStop(0,   `rgba(255,255,255,${chargeP})`);
            pulseGrad.addColorStop(0.5, `rgba(0,150,255,${chargeP * 0.8})`);
            pulseGrad.addColorStop(1,   `rgba(0,0,200,0)`);
            ctx.fillStyle = pulseGrad;
            ctx.beginPath();
            ctx.arc(sx, sy, pulseR, 0, Math.PI * 2);
            ctx.fill();
 
            // Linhas de energia convergindo para o peito
            ctx.strokeStyle = `rgba(0,200,255,${chargeP * 0.7})`;
            ctx.lineWidth = 1.5;
            ctx.shadowColor = '#00ccff';
            ctx.shadowBlur = 10;
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                const fromX = sx + Math.cos(a) * (pulseR + 30);
                const fromY = sy + Math.sin(a) * (pulseR + 30);
                ctx.globalAlpha = chargeP * 0.6;
                ctx.beginPath();
                ctx.moveTo(fromX, fromY);
                ctx.lineTo(sx, sy);
                ctx.stroke();
            }
        }
 
        // ── FASE 2: feixe principal (p >= 0.15) ─────────────
        if (p >= 0.15) {
            const beamP = Math.min((p - 0.15) / 0.6, 1);
 
            // Distorção de ar (halo externo muito difuso)
            ctx.globalAlpha = beamP * 0.08;
            ctx.strokeStyle = `rgba(200,240,255,1)`;
            ctx.lineWidth = 120;
            ctx.lineCap = 'butt';
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
 
            // Halo azul externo
            ctx.globalAlpha = beamP * 0.25;
            ctx.strokeStyle = `rgba(80,180,255,1)`;
            ctx.lineWidth = 70;
            ctx.shadowColor = '#0088ff';
            ctx.shadowBlur = 30;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
 
            // Raio azul principal
            ctx.globalAlpha = beamP * 0.85;
            ctx.strokeStyle = `rgba(0,140,255,1)`;
            ctx.lineWidth = 28;
            ctx.shadowColor = '#00aaff';
            ctx.shadowBlur = 25;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
 
            // Núcleo branco central
            ctx.globalAlpha = beamP * 1;
            ctx.strokeStyle = `rgba(255,255,255,1)`;
            ctx.lineWidth = 8;
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 18;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
 
            // Partículas e faíscas nas bordas do feixe
            ctx.shadowBlur = 8;
            for (const ep of this.edgeParticles) {
                const traveled = ep.t + (ep.speed / 300) * (p - 0.15);
                const tt = traveled % 1;
                const px = sx + (ex - sx) * tt;
                const py = sy + (ey - sy) * tt;
                const ox = Math.cos(this.perpAngle) * ep.side * ep.offset;
                const oy = Math.sin(this.perpAngle) * ep.side * ep.offset;
 
                ctx.globalAlpha = ep.alpha * beamP * (1 - tt * 0.3);
                ctx.fillStyle = '#80ddff';
                ctx.shadowColor = '#00ccff';
                ctx.beginPath();
                ctx.arc(px + ox * 0.4, py + oy * 0.4, 2.5, 0, Math.PI * 2);
                ctx.fill();
            }
 
            // Vibração das bordas (linhas de energia paralelas finas)
            for (let v = 0; v < 4; v++) {
                const vOff = (v % 2 === 0 ? 1 : -1) * (12 + v * 4);
                const vx1  = sx + Math.cos(this.perpAngle) * vOff;
                const vy1  = sy + Math.sin(this.perpAngle) * vOff;
                const vx2  = ex + Math.cos(this.perpAngle) * vOff;
                const vy2  = ey + Math.sin(this.perpAngle) * vOff;
                ctx.globalAlpha = beamP * 0.25 * (0.5 + Math.sin(Date.now() / 50 + v) * 0.5);
                ctx.strokeStyle = `rgba(150,220,255,1)`;
                ctx.lineWidth   = 1.5;
                ctx.shadowBlur  = 4;
                ctx.beginPath();
                ctx.moveTo(vx1, vy1);
                ctx.lineTo(vx2, vy2);
                ctx.stroke();
            }
        }
 
        // ── FASE 3: impacto no alvo (p >= 0.55) ─────────────
        if (p >= 0.55) {
            const impP = Math.min((p - 0.55) / 0.45, 1);
            const impInv = 1 - impP;
 
            // Explosão luminosa no ponto atingido
            const impR = 15 + impP * 55;
            const impGrad = ctx.createRadialGradient(ex, ey, 0, ex, ey, impR);
            impGrad.addColorStop(0,   `rgba(255,255,255,${impInv * 0.95})`);
            impGrad.addColorStop(0.3, `rgba(50,180,255,${impInv * 0.8})`);
            impGrad.addColorStop(1,   `rgba(0,50,180,0)`);
            ctx.globalAlpha = 1;
            ctx.fillStyle = impGrad;
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.arc(ex, ey, impR, 0, Math.PI * 2);
            ctx.fill();
 
            // Ondas de energia se espalhando
            for (let w = 0; w < 3; w++) {
                const wR    = (impR * 0.4 + impP * 40) * (1 + w * 0.4);
                const wAlpha = impInv * (1 - w * 0.3) * 0.5;
                ctx.globalAlpha = wAlpha;
                ctx.strokeStyle = `rgba(0,180,255,1)`;
                ctx.lineWidth   = 2.5 - w * 0.5;
                ctx.shadowColor = '#00aaff';
                ctx.shadowBlur  = 10;
                ctx.beginPath();
                ctx.arc(ex, ey, wR, 0, Math.PI * 2);
                ctx.stroke();
            }
 
            // Rachaduras de luz azul (sobrecarga do reator)
            ctx.lineCap = 'round';
            for (const cr of this.cracks) {
                const crLen = cr.len * impP;
                ctx.globalAlpha = impInv * 0.8;
                ctx.strokeStyle = `rgba(100,220,255,1)`;
                ctx.lineWidth   = cr.width * impInv;
                ctx.shadowColor = '#00ccff';
                ctx.shadowBlur  = 8;
                ctx.beginPath();
                ctx.moveTo(ex, ey);
                ctx.lineTo(ex + Math.cos(cr.angle) * crLen, ey + Math.sin(cr.angle) * crLen);
                ctx.stroke();
            }
        }
 
        ctx.restore();
    }
}
 
export class CaptainMarvelLaserEffect extends Effect {
    constructor(startX, startY, endX, endY) {
        super('captainMarvelLaser', startX, startY, 280);
        this.endX = endX;
        this.endY = endY;
        this.angle = Math.atan2(endY - startY, endX - startX);
        this.length = Math.hypot(endX - startX, endY - startY);
 
        // Partículas de poeira estelar no rastro
        this.stardust = Array.from({ length: 20 }, (_, i) => ({
            t:      (i / 20) + Math.random() * 0.04,   // posição ao longo do feixe
            offX:   (Math.random() - 0.5) * 10,        // desvio lateral
            offY:   (Math.random() - 0.5) * 10,
            size:   1.2 + Math.random() * 2.2,
            delay:  Math.random() * 0.3,               // começa a brilhar depois
            twinkle: Math.random() * Math.PI * 2,      // fase aleatória de cintilação
        }));
    }
 
    draw(ctx) {
        const p   = this.getProgress();   // 0 → 1
        const inv = 1 - p;
        const sx = this.x,   sy = this.y;
        const ex = this.endX, ey = this.endY;
 
        ctx.save();
 
        // ── Halo externo dourado difuso ──────────────────────
        ctx.globalAlpha = inv * 0.18;
        ctx.strokeStyle = 'rgba(255, 200, 50, 1)';
        ctx.lineWidth   = 22;
        ctx.lineCap     = 'round';
        ctx.shadowColor = '#ffcc00';
        ctx.shadowBlur  = 18;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
 
        // ── Camada dourada média ─────────────────────────────
        ctx.globalAlpha = inv * 0.55;
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth   = 7;
        ctx.shadowBlur  = 12;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
 
        // ── Núcleo branco-dourado ultra fino ─────────────────
        ctx.globalAlpha = inv * 0.95;
        ctx.strokeStyle = '#fffbe6';
        ctx.lineWidth   = 2.5;
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur  = 8;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
 
        // ── Poeira de estrelas (rastro cintilante) ───────────
        const perp = this.angle + Math.PI / 2;
        for (const sd of this.stardust) {
            if (p < sd.delay) continue;
            const fadeP  = (p - sd.delay) / (1 - sd.delay);
            const twinkA = 0.5 + 0.5 * Math.sin(sd.twinkle + p * 18);
            const alpha  = (1 - fadeP) * twinkA * 0.85;
            if (alpha <= 0) continue;
 
            const px = sx + (ex - sx) * sd.t + Math.cos(perp) * sd.offX;
            const py = sy + (ey - sy) * sd.t + Math.sin(perp) * sd.offY;
 
            ctx.globalAlpha = alpha;
            ctx.fillStyle   = fadeP < 0.5 ? '#fffde0' : '#FFD700';
            ctx.shadowColor = '#FFD700';
            ctx.shadowBlur  = 6;
            ctx.beginPath();
            ctx.arc(px, py, sd.size * (1 - fadeP * 0.5), 0, Math.PI * 2);
            ctx.fill();
        }
 
        // ── Brilho residual na origem (mão) ──────────────────
        const handGlow = inv * 0.7;
        const hGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, 14 + inv * 8);
        hGrad.addColorStop(0,   `rgba(255, 240, 150, ${handGlow})`);
        hGrad.addColorStop(0.5, `rgba(255, 200, 0,   ${handGlow * 0.5})`);
        hGrad.addColorStop(1,   `rgba(255, 150, 0,   0)`);
        ctx.globalAlpha = 1;
        ctx.fillStyle   = hGrad;
        ctx.shadowBlur  = 0;
        ctx.beginPath();
        ctx.arc(sx, sy, 14 + inv * 8, 0, Math.PI * 2);
        ctx.fill();
 
        ctx.restore();
    }
}
 
export class CaptainMarvelImpactEffect extends Effect {
    constructor(x, y) {
        super('captainMarvelImpact', x, y, 350);
        this.maxRadius = 38;
        // Fragmentos de energia cósmica (mini explosões de luz solar)
        this.fragments = Array.from({ length: 12 }, () => ({
            angle:  Math.random() * Math.PI * 2,
            speed:  55 + Math.random() * 70,
            length: 6  + Math.random() * 12,
            size:   1.5 + Math.random() * 2,
        }));
    }
 
    draw(ctx) {
        const p   = this.getProgress();
        const inv = 1 - p;
 
        ctx.save();
 
        // Flash central dourado-branco
        const flashR = this.maxRadius * (0.2 + p * 0.8);
        const fGrad  = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, flashR);
        fGrad.addColorStop(0,   `rgba(255, 255, 220, ${inv * 0.95})`);
        fGrad.addColorStop(0.3, `rgba(255, 215,   0, ${inv * 0.8})`);
        fGrad.addColorStop(0.7, `rgba(255, 140,   0, ${inv * 0.4})`);
        fGrad.addColorStop(1,   `rgba(255, 100,   0, 0)`);
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, flashR, 0, Math.PI * 2);
        ctx.fill();
 
        // Anel de expansão dourado
        ctx.strokeStyle = `rgba(255, 210, 0, ${inv * 0.7})`;
        ctx.lineWidth   = 2 * inv;
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur  = 10;
        ctx.beginPath();
        ctx.arc(this.x, this.y, flashR * 0.85, 0, Math.PI * 2);
        ctx.stroke();
 
        // Fragmentos de energia cósmica
        ctx.lineCap = 'round';
        for (const fr of this.fragments) {
            const dist = fr.speed * p;
            const fx   = this.x + Math.cos(fr.angle) * dist;
            const fy   = this.y + Math.sin(fr.angle) * dist;
            const ex   = fx + Math.cos(fr.angle) * fr.length * inv;
            const ey   = fy + Math.sin(fr.angle) * fr.length * inv;
 
            // Linha de energia
            ctx.globalAlpha = inv * 0.8;
            ctx.strokeStyle = p < 0.4 ? '#fffde0' : '#FFD700';
            ctx.lineWidth   = fr.size * inv;
            ctx.shadowColor = '#FFD700';
            ctx.shadowBlur  = 8;
            ctx.beginPath();
            ctx.moveTo(fx, fy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
 
            // Ponto brilhante na ponta
            ctx.globalAlpha = inv * 0.9;
            ctx.fillStyle   = '#fffde0';
            ctx.shadowBlur  = 6;
            ctx.beginPath();
            ctx.arc(ex, ey, fr.size * 0.8 * inv, 0, Math.PI * 2);
            ctx.fill();
        }
 
        ctx.restore();
    }
}
 
export class ThorLightningBoltEffect extends Effect {
    constructor(sourceX, sourceY, targetX, targetY, isPrimary = true) {
        super('thorLightningBolt', sourceX, sourceY, isPrimary ? 260 : 200);
        this.targetX   = targetX;
        this.targetY   = targetY;
        this.isPrimary = isPrimary;
        this.angle     = Math.atan2(targetY - sourceY, targetX - sourceX);
        this.perpAngle = this.angle + Math.PI / 2;
 
        // Gera segmentos do raio principal (randomizados uma vez, estáveis durante o frame)
        const numSeg = isPrimary ? 14 : 10;
        this.segments = this._buildSegments(sourceX, sourceY, targetX, targetY, numSeg, isPrimary ? 32 : 18);
 
        // Ramificações menores saindo do raio principal
        this.branches = isPrimary ? Array.from({ length: 5 }, () => {
            const t      = 0.2 + Math.random() * 0.6;
            const branchX = sourceX + (targetX - sourceX) * t;
            const branchY = sourceY + (targetY - sourceY) * t;
            const side    = Math.random() > 0.5 ? 1 : -1;
            const len     = 25 + Math.random() * 40;
            const brAngle = this.angle + (Math.PI / 2) * side * (0.5 + Math.random() * 0.5);
            const segs    = this._buildSegments(
                branchX, branchY,
                branchX + Math.cos(brAngle) * len,
                branchY + Math.sin(brAngle) * len,
                5, 10
            );
            return { segs, t };
        }) : [];
    }
 
    _buildSegments(x1, y1, x2, y2, count, spread) {
        const pts = [{ x: x1, y: y1 }];
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const perp  = angle + Math.PI / 2;
        for (let i = 1; i < count; i++) {
            const ratio = i / count;
            const mx = x1 + (x2 - x1) * ratio;
            const my = y1 + (y2 - y1) * ratio;
            const off = (i % 2 === 0 ? 1 : -1) * spread * (0.4 + Math.random() * 0.6);
            pts.push({ x: mx + Math.cos(perp) * off, y: my + Math.sin(perp) * off });
        }
        pts.push({ x: x2, y: y2 });
        return pts;
    }
 
    _drawZigzag(ctx, segs) {
        ctx.beginPath();
        ctx.moveTo(segs[0].x, segs[0].y);
        for (let i = 1; i < segs.length; i++) {
            ctx.lineTo(segs[i].x, segs[i].y);
        }
        ctx.stroke();
    }
 
    draw(ctx) {
        const p   = this.getProgress();
        const inv = 1 - p;
 
        ctx.save();
        ctx.lineCap  = 'round';
        ctx.lineJoin = 'round';
 
        if (this.isPrimary) {
            // Halo azul externo muito difuso
            ctx.globalAlpha = inv * 0.22;
            ctx.strokeStyle = 'rgba(80, 160, 255, 1)';
            ctx.lineWidth   = 28;
            ctx.shadowColor = '#4488ff';
            ctx.shadowBlur  = 30;
            this._drawZigzag(ctx, this.segments);
 
            // Camada azul elétrico
            ctx.globalAlpha = inv * 0.65;
            ctx.strokeStyle = '#3399ff';
            ctx.lineWidth   = 10;
            ctx.shadowBlur  = 18;
            this._drawZigzag(ctx, this.segments);
 
            // Núcleo branco puro
            ctx.globalAlpha = inv * 1;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth   = 3.5;
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur  = 12;
            this._drawZigzag(ctx, this.segments);
        } else {
            // Raio de ricochete — azul mais fino
            ctx.globalAlpha = inv * 0.7;
            ctx.strokeStyle = '#66aaff';
            ctx.lineWidth   = 6;
            ctx.shadowColor = '#3399ff';
            ctx.shadowBlur  = 14;
            this._drawZigzag(ctx, this.segments);
 
            ctx.globalAlpha = inv * 0.9;
            ctx.strokeStyle = '#ddeeff';
            ctx.lineWidth   = 2;
            ctx.shadowBlur  = 8;
            this._drawZigzag(ctx, this.segments);
        }
 
        // Ramificações
        for (const br of this.branches) {
            ctx.globalAlpha = inv * 0.55;
            ctx.strokeStyle = '#88ccff';
            ctx.lineWidth   = 2;
            ctx.shadowColor = '#3399ff';
            ctx.shadowBlur  = 8;
            this._drawZigzag(ctx, br.segs);
        }
 
        ctx.restore();
    }
}
 
 
// ============================================================
// PASSO 1-B — effects.js
// Impacto no chão: rachaduras elétricas + ondas + arcos residuais
// ============================================================
 
export class ThorStrikeImpactEffect extends Effect {
    constructor(x, y, isStunned = false) {
        super('thorStrikeImpact', x, y, isStunned ? 1200 : 600);
        this.isStunned  = isStunned;
        this.maxRadius  = isStunned ? 55 : 35;
 
        // Rachaduras no chão (só se stunnou)
        this.cracks = isStunned ? Array.from({ length: 8 }, () => ({
            angle:    Math.random() * Math.PI * 2,
            len:      20 + Math.random() * 35,
            width:    1.2 + Math.random() * 1.8,
            branches: Math.random() > 0.5 ? [{
                splitAt: 0.5 + Math.random() * 0.3,
                angle:   Math.random() * Math.PI * 2,
                len:     8 + Math.random() * 16,
            }] : [],
        })) : [];
 
        // Arcos residuais de eletricidade saltando no solo
        this.arcs = isStunned ? Array.from({ length: 6 }, () => ({
            angle:    Math.random() * Math.PI * 2,
            radius:   10 + Math.random() * 30,
            delay:    Math.random() * 0.4,
            duration: 0.25 + Math.random() * 0.3,
        })) : [];
 
        // Partículas de luz azul subindo
        this.particles = Array.from({ length: isStunned ? 18 : 10 }, () => ({
            x:       x + (Math.random() - 0.5) * (isStunned ? 60 : 35),
            y:       y + (Math.random() - 0.5) * 20,
            vy:      -(25 + Math.random() * 50),   // sobe
            vx:      (Math.random() - 0.5) * 20,
            size:    1.5 + Math.random() * 2.5,
            delay:   Math.random() * 0.3,
        }));
    }
 
    draw(ctx) {
        const p   = this.getProgress();
        const inv = 1 - p;
        const dt  = this.duration / 1000;
 
        ctx.save();
 
        // ── Ondas circulares de energia elétrica no chão ──────
        for (let w = 0; w < (this.isStunned ? 3 : 2); w++) {
            const wP  = Math.max(0, (p - w * 0.15));
            const wR  = this.maxRadius * wP * (1 + w * 0.3);
            const wA  = (1 - wP) * (1 - w * 0.3) * 0.6;
            if (wA <= 0) continue;
 
            ctx.globalAlpha = wA;
            ctx.strokeStyle = this.isStunned ? '#66aaff' : '#99ccff';
            ctx.lineWidth   = 2.5 - w * 0.5;
            ctx.shadowColor = '#3399ff';
            ctx.shadowBlur  = 10;
            ctx.beginPath();
            ctx.arc(this.x, this.y, wR, 0, Math.PI * 2);
            ctx.stroke();
        }
 
        // ── Flash central de impacto ──────────────────────────
        if (p < 0.3) {
            const flashP = p / 0.3;
            const fR     = this.maxRadius * 0.6 * flashP;
            const fGrad  = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, fR);
            fGrad.addColorStop(0,   `rgba(255,255,255,${(1 - flashP) * 0.9})`);
            fGrad.addColorStop(0.4, `rgba(100,180,255,${(1 - flashP) * 0.7})`);
            fGrad.addColorStop(1,   'rgba(0,80,200,0)');
            ctx.globalAlpha = 1;
            ctx.fillStyle   = fGrad;
            ctx.shadowBlur  = 0;
            ctx.beginPath();
            ctx.arc(this.x, this.y, fR, 0, Math.PI * 2);
            ctx.fill();
        }
 
        // ── Rachaduras elétricas no chão (só com stun) ────────
        if (this.isStunned) {
            ctx.lineCap = 'round';
            for (const cr of this.cracks) {
                const crLen = cr.len * Math.min(p * 5, 1);
                const crA   = inv * 0.85;
                if (crA <= 0) continue;
 
                ctx.globalAlpha = crA;
                ctx.strokeStyle = p < 0.3 ? '#aaddff' : '#3399ff';
                ctx.lineWidth   = cr.width * inv;
                ctx.shadowColor = '#3399ff';
                ctx.shadowBlur  = 7;
 
                const ex = this.x + Math.cos(cr.angle) * crLen;
                const ey = this.y + Math.sin(cr.angle) * crLen;
                ctx.beginPath();
                ctx.moveTo(this.x, this.y);
                ctx.lineTo(ex, ey);
                ctx.stroke();
 
                // Sub-ramificação da rachadura
                for (const br of cr.branches) {
                    const brStart = crLen * br.splitAt;
                    const bsx     = this.x + Math.cos(cr.angle) * brStart;
                    const bsy     = this.y + Math.sin(cr.angle) * brStart;
                    const bex     = bsx + Math.cos(br.angle) * br.len * Math.min(p * 5, 1) * inv;
                    const bey     = bsy + Math.sin(br.angle) * br.len * Math.min(p * 5, 1) * inv;
                    ctx.globalAlpha = crA * 0.6;
                    ctx.lineWidth   = cr.width * 0.6 * inv;
                    ctx.beginPath();
                    ctx.moveTo(bsx, bsy);
                    ctx.lineTo(bex, bey);
                    ctx.stroke();
                }
            }
 
            // ── Arcos residuais saltando no solo ──────────────
            for (const arc of this.arcs) {
                if (p < arc.delay || p > arc.delay + arc.duration) continue;
                const arcP = (p - arc.delay) / arc.duration;
                const arcA = Math.sin(arcP * Math.PI) * 0.8;
                const ax1  = this.x + Math.cos(arc.angle) * arc.radius * 0.3;
                const ay1  = this.y + Math.sin(arc.angle) * arc.radius * 0.3;
                const ax2  = this.x + Math.cos(arc.angle) * arc.radius;
                const ay2  = this.y + Math.sin(arc.angle) * arc.radius;
                const midX = (ax1 + ax2) / 2 + Math.cos(arc.angle + Math.PI / 2) * 15 * (Math.random() > 0.5 ? 1 : -1);
                const midY = (ay1 + ay2) / 2 + Math.sin(arc.angle + Math.PI / 2) * 15;
 
                ctx.globalAlpha = arcA;
                ctx.strokeStyle = '#88ddff';
                ctx.lineWidth   = 1.5;
                ctx.shadowColor = '#3399ff';
                ctx.shadowBlur  = 8;
                ctx.beginPath();
                ctx.moveTo(ax1, ay1);
                ctx.quadraticCurveTo(midX, midY, ax2, ay2);
                ctx.stroke();
            }
        }
 
        // ── Partículas de luz azul subindo ────────────────────
        const elapsed = p * (this.duration / 1000);
        for (const pt of this.particles) {
            if (p < pt.delay) continue;
            const ptElapsed = elapsed - pt.delay * (this.duration / 1000);
            const ptAge     = ptElapsed / ((this.duration / 1000) * 0.8);
            if (ptAge > 1) continue;
 
            const px = pt.x + pt.vx * ptElapsed;
            const py = pt.y + pt.vy * ptElapsed;
            const pa = (1 - ptAge) * 0.85;
 
            ctx.globalAlpha = pa;
            ctx.fillStyle   = ptAge < 0.4 ? '#aaddff' : '#3377ff';
            ctx.shadowColor = '#3399ff';
            ctx.shadowBlur  = 7;
            ctx.beginPath();
            ctx.arc(px, py, pt.size * (1 - ptAge * 0.5), 0, Math.PI * 2);
            ctx.fill();
        }
 
        ctx.restore();
    }
}
 
 export class NickFuryImpactEffect extends Effect {
    constructor(x, y) {
        super('nickfuryImpact', x, y, 500);
        this.maxRadius = 32;
 
        // Faíscas se espalhando
        this.sparks = Array.from({ length: 14 }, () => ({
            angle:  Math.random() * Math.PI * 2,
            speed:  50 + Math.random() * 70,
            length: 5  + Math.random() * 10,
            size:   1  + Math.random() * 1.5,
        }));
 
        // Holograma S.H.I.E.L.D. (mostra só nos primeiros 80ms)
        this.shieldLogoRadius = 14;
        this.showLogoUntil    = this.startTime + 80;
    }
 
    draw(ctx) {
        const p   = this.getProgress();  // 0→1
        const inv = 1 - p;
        const now = Date.now();
 
        ctx.save();
 
        // ── Flash de impacto azul-branco ──────────────────────
        if (p < 0.25) {
            const fp    = p / 0.25;
            const flashR = this.maxRadius * 0.5 * fp;
            const fGrad  = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, flashR);
            fGrad.addColorStop(0,   `rgba(255,255,255,${(1 - fp) * 0.95})`);
            fGrad.addColorStop(0.4, `rgba(80,180,255,${(1 - fp) * 0.8})`);
            fGrad.addColorStop(1,    'rgba(0,80,200,0)');
            ctx.fillStyle = fGrad;
            ctx.beginPath();
            ctx.arc(this.x, this.y, flashR, 0, Math.PI * 2);
            ctx.fill();
        }
 
        // ── Pulso circular azul no chão ───────────────────────
        const pulseR = this.maxRadius * Math.min(p * 4, 1);
        ctx.globalAlpha = inv * 0.6;
        ctx.strokeStyle = '#00aaff';
        ctx.lineWidth   = 2.5 * inv;
        ctx.shadowColor = '#0088ff';
        ctx.shadowBlur  = 10;
        ctx.beginPath();
        ctx.arc(this.x, this.y, pulseR, 0, Math.PI * 2);
        ctx.stroke();
 
        // Segundo pulso mais lento
        const pulse2R = this.maxRadius * Math.min(p * 2.5, 1) * 0.6;
        ctx.globalAlpha = inv * 0.35;
        ctx.lineWidth   = 1.5;
        ctx.shadowBlur  = 6;
        ctx.beginPath();
        ctx.arc(this.x, this.y, pulse2R, 0, Math.PI * 2);
        ctx.stroke();
 
        // ── Faíscas elétricas se espalhando ───────────────────
        ctx.lineCap = 'round';
        for (const sp of this.sparks) {
            const dist = sp.speed * p;
            const sx   = this.x + Math.cos(sp.angle) * dist;
            const sy   = this.y + Math.sin(sp.angle) * dist;
            const ex   = sx + Math.cos(sp.angle) * sp.length * inv;
            const ey   = sy + Math.sin(sp.angle) * sp.length * inv;
 
            ctx.globalAlpha = inv * 0.85;
            ctx.strokeStyle = p < 0.3 ? '#aaddff' : '#0099ff';
            ctx.lineWidth   = sp.size * inv;
            ctx.shadowColor = '#00aaff';
            ctx.shadowBlur  = 7;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
 
            // Pontinha brilhante
            ctx.globalAlpha = inv * 0.9;
            ctx.fillStyle   = '#ddeeff';
            ctx.shadowBlur  = 5;
            ctx.beginPath();
            ctx.arc(ex, ey, sp.size * 0.7 * inv, 0, Math.PI * 2);
            ctx.fill();
        }
 
        // ── Holograma S.H.I.E.L.D. (anel de águia estilizado) ─
        if (now < this.showLogoUntil) {
            const holoAlpha = 1 - (now - this.startTime) / 80;
            const r = this.shieldLogoRadius;
 
            ctx.globalAlpha = holoAlpha * 0.85;
            ctx.strokeStyle = '#00ccff';
            ctx.lineWidth   = 1.5;
            ctx.shadowColor = '#00aaff';
            ctx.shadowBlur  = 12;
 
            // Círculo externo
            ctx.beginPath();
            ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
            ctx.stroke();
 
            // Linhas cruzadas (estilo alvo/holograma tático)
            ctx.lineWidth = 1;
            ctx.shadowBlur = 6;
            for (let i = 0; i < 4; i++) {
                const a = (i / 4) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(
                    this.x + Math.cos(a) * (r * 0.4),
                    this.y + Math.sin(a) * (r * 0.4)
                );
                ctx.lineTo(
                    this.x + Math.cos(a) * r,
                    this.y + Math.sin(a) * r
                );
                ctx.stroke();
            }
 
            // Círculo interno
            ctx.beginPath();
            ctx.arc(this.x, this.y, r * 0.3, 0, Math.PI * 2);
            ctx.stroke();
        }
 
        ctx.restore();
    }
}

export class NickFuryStaticEffect extends Effect {
    constructor(x, y) {
        super('nickfuryStatic', x, y, 320);
        this.arcs = Array.from({ length: 8 }, () => ({
            angle:    Math.random() * Math.PI * 2,
            radius:   8 + Math.random() * 14,
            delay:    Math.random() * 0.5,
            duration: 0.2 + Math.random() * 0.25,
            curve:    (Math.random() - 0.5) * 20,
        }));
    }
 
    draw(ctx) {
        const p   = this.getProgress();
        const inv = 1 - p;
 
        ctx.save();
        ctx.lineCap = 'round';
 
        for (const arc of this.arcs) {
            if (p < arc.delay || p > arc.delay + arc.duration) continue;
            const arcP = (p - arc.delay) / arc.duration;
            const alpha = Math.sin(arcP * Math.PI) * inv * 0.75;
 
            const ax1  = this.x + Math.cos(arc.angle) * arc.radius * 0.3;
            const ay1  = this.y + Math.sin(arc.angle) * arc.radius * 0.3;
            const ax2  = this.x + Math.cos(arc.angle) * arc.radius;
            const ay2  = this.y + Math.sin(arc.angle) * arc.radius;
            const midX = (ax1 + ax2) / 2 + Math.cos(arc.angle + Math.PI / 2) * arc.curve;
            const midY = (ay1 + ay2) / 2 + Math.sin(arc.angle + Math.PI / 2) * arc.curve;
 
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = '#55ccff';
            ctx.lineWidth   = 1.2;
            ctx.shadowColor = '#0099ff';
            ctx.shadowBlur  = 7;
            ctx.beginPath();
            ctx.moveTo(ax1, ay1);
            ctx.quadraticCurveTo(midX, midY, ax2, ay2);
            ctx.stroke();
        }
 
        ctx.restore();
    }
}

export class USAgentTacticalImpactEffect extends Effect {
    constructor(x, y) {
        super('usagentTacticalImpact', x, y, 420);
        this.maxRadius = 30;
 
        // Faíscas azuladas escapando
        this.sparks = Array.from({ length: 12 }, () => ({
            angle:  Math.random() * Math.PI * 2,
            speed:  40 + Math.random() * 55,
            length: 4  + Math.random() * 9,
            size:   0.8 + Math.random() * 1.2,
            delay:  0.08 + Math.random() * 0.12,  // aparecem DEPOIS do silêncio
        }));
    }
 
    draw(ctx) {
        const p   = this.getProgress();  // 0→1
        const inv = 1 - p;
 
        ctx.save();
 
        // ── FASE 1: Silêncio visual — "engole a luz" (p < 0.15) ─
        if (p < 0.15) {
            const absorbP = p / 0.15;
            const absorbR = this.maxRadius * 0.7 * absorbP;
 
            // Círculo que "absorve" — preto com borda azul escuro
            ctx.globalAlpha = (1 - absorbP) * 0.85;
            ctx.fillStyle   = 'rgba(0, 0, 10, 0.95)';
            ctx.shadowColor = 'rgba(20,40,120,0.4)';
            ctx.shadowBlur  = 8;
            ctx.beginPath();
            ctx.arc(this.x, this.y, absorbR, 0, Math.PI * 2);
            ctx.fill();
 
            // Borda azul escuro ao redor do vazio
            ctx.globalAlpha = (1 - absorbP) * 0.6;
            ctx.strokeStyle = 'rgba(30, 60, 180, 0.9)';
            ctx.lineWidth   = 2;
            ctx.shadowBlur  = 10;
            ctx.beginPath();
            ctx.arc(this.x, this.y, absorbR, 0, Math.PI * 2);
            ctx.stroke();
        }
 
        // ── FASE 2: Estouro azul escuro (p >= 0.12) ──────────
        if (p >= 0.12) {
            const burstP = Math.min((p - 0.12) / 0.5, 1);
            const burstR = this.maxRadius * burstP;
 
            const bGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, burstR);
            bGrad.addColorStop(0,   `rgba(30,  80, 200, ${(1 - burstP) * 0.7})`);
            bGrad.addColorStop(0.5, `rgba(10,  40, 120, ${(1 - burstP) * 0.5})`);
            bGrad.addColorStop(1,    'rgba(0,   0,  30, 0)');
            ctx.globalAlpha = 1;
            ctx.fillStyle   = bGrad;
            ctx.shadowBlur  = 0;
            ctx.beginPath();
            ctx.arc(this.x, this.y, burstR, 0, Math.PI * 2);
            ctx.fill();
 
            // Anel de expansão azul escuro
            ctx.globalAlpha = (1 - burstP) * 0.65;
            ctx.strokeStyle = 'rgba(40, 90, 220, 1)';
            ctx.lineWidth   = 2 * (1 - burstP);
            ctx.shadowColor = 'rgba(30,80,200,0.6)';
            ctx.shadowBlur  = 8;
            ctx.beginPath();
            ctx.arc(this.x, this.y, burstR * 0.9, 0, Math.PI * 2);
            ctx.stroke();
        }
 
        // ── Faíscas azuladas (aparecem após o silêncio) ───────
        ctx.lineCap = 'round';
        for (const sp of this.sparks) {
            if (p < sp.delay) continue;
            const spP  = (p - sp.delay) / (1 - sp.delay);
            const alpha = (1 - spP) * 0.85;
            const dist  = sp.speed * spP;
            const sx    = this.x + Math.cos(sp.angle) * dist;
            const sy    = this.y + Math.sin(sp.angle) * dist;
            const ex    = sx + Math.cos(sp.angle) * sp.length * (1 - spP);
            const ey    = sy + Math.sin(sp.angle) * sp.length * (1 - spP);
 
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = spP < 0.4 ? 'rgba(150,180,255,1)' : 'rgba(40,90,220,1)';
            ctx.lineWidth   = sp.size * (1 - spP);
            ctx.shadowColor = 'rgba(40,100,220,0.6)';
            ctx.shadowBlur  = 6;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
        }
 
        ctx.restore();
    }
}
 
 
// ============================================================
// PASSO 2-B — effects.js (cole logo abaixo)
// Glitch digital no inimigo por 0.2s após o impacto
// ============================================================
 
export class USAgentGlitchEffect extends Effect {
    constructor(x, y) {
        super('usagentGlitch', x, y, 220);
        this.width  = 28;
        this.height = 36;
        // Linhas de interferência digital
        this.lines = Array.from({ length: 6 }, () => ({
            yOffset: (Math.random() - 0.5) * 30,
            width:   8 + Math.random() * 18,
            xShift:  (Math.random() - 0.5) * 10,
            delay:   Math.random() * 0.4,
            dur:     0.15 + Math.random() * 0.2,
            color:   Math.random() > 0.5 ? 'rgba(0,0,0,0.8)' : 'rgba(20,60,180,0.7)',
        }));
    }
 
    draw(ctx) {
        const p   = this.getProgress();
        const inv = 1 - p;
 
        ctx.save();
 
        // Cada linha de glitch aparece e desaparece em momentos diferentes
        for (const ln of this.lines) {
            if (p < ln.delay || p > ln.delay + ln.dur) continue;
            const lp = (p - ln.delay) / ln.dur;
            const alpha = Math.sin(lp * Math.PI) * inv * 0.85;
 
            ctx.globalAlpha = alpha;
            ctx.fillStyle   = ln.color;
            ctx.shadowBlur  = 0;
            ctx.fillRect(
                this.x - ln.width / 2 + ln.xShift,
                this.y + ln.yOffset - 2,
                ln.width,
                3 + Math.random() * 2  // altura ligeiramente aleatória por frame = tremido
            );
        }
 
        // Contorno externo de interferência (pisca)
        const flicker = Math.sin(p * 60) > 0;
        if (flicker && p < 0.7) {
            ctx.globalAlpha = inv * 0.35;
            ctx.strokeStyle = 'rgba(30,80,200,0.8)';
            ctx.lineWidth   = 1;
            ctx.shadowColor = 'rgba(30,80,200,0.4)';
            ctx.shadowBlur  = 5;
            ctx.strokeRect(
                this.x - this.width / 2,
                this.y - this.height / 2,
                this.width,
                this.height
            );
        }
 
        ctx.restore();
    }
}
 
export class EmmaChargeEffect extends Effect {
    constructor(x, y, chargeLevel) {
        // chargeLevel: 0→1 indica intensidade
        super('emmaCharge', x, y, 600);
        this.chargeLevel = Math.min(chargeLevel, 1);
        // Rachaduras de luz azul/branca pulsando
        this.cracks = Array.from({ length: 8 }, () => ({
            angle: Math.random() * Math.PI * 2,
            len:   15 + Math.random() * 30 * chargeLevel,
            width: 0.8 + Math.random() * 1.5,
            branches: Math.random() > 0.6 ? [{
                splitAt: 0.4 + Math.random() * 0.4,
                angle:   Math.random() * Math.PI * 2,
                len:     6 + Math.random() * 12,
            }] : [],
        }));
        // Partículas sendo puxadas para o centro
        this.particles = Array.from({ length: 10 }, () => ({
            angle: Math.random() * Math.PI * 2,
            startDist: 30 + Math.random() * 40,
            size: 1 + Math.random() * 1.5,
            delay: Math.random() * 0.5,
        }));
    }
 
    draw(ctx) {
        const p   = this.getProgress();
        const inv = 1 - p;
        const cl  = this.chargeLevel;
 
        ctx.save();
        ctx.lineCap = 'round';
 
        // ── Aura de vidro leitoso ao redor do corpo ───────────
        const auraR = 30 + cl * 20;
        const aGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, auraR);
        aGrad.addColorStop(0,   `rgba(200,230,255,${inv * 0.25 * cl})`);
        aGrad.addColorStop(0.5, `rgba(150,200,255,${inv * 0.15 * cl})`);
        aGrad.addColorStop(1,    'rgba(100,150,255,0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle   = aGrad;
        ctx.shadowBlur  = 0;
        ctx.beginPath();
        ctx.arc(this.x, this.y, auraR, 0, Math.PI * 2);
        ctx.fill();
 
        // ── Distorção do ar (anel de shimmer) ─────────────────
        ctx.globalAlpha = inv * 0.18 * cl;
        ctx.strokeStyle = 'rgba(180,220,255,0.5)';
        ctx.lineWidth   = 3 + cl * 4;
        ctx.shadowColor = '#aaddff';
        ctx.shadowBlur  = 12;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 28 + cl * 15 + p * 8, 0, Math.PI * 2);
        ctx.stroke();
 
        // ── Rachaduras de luz azul/branca ─────────────────────
        for (const cr of this.cracks) {
            const crLen = cr.len * Math.min(p * 3, 1);
            const ex = this.x + Math.cos(cr.angle) * crLen;
            const ey = this.y + Math.sin(cr.angle) * crLen;
 
            ctx.globalAlpha = inv * 0.9 * (0.5 + cl * 0.5);
            ctx.strokeStyle = p < 0.3 ? '#ffffff' : '#88ccff';
            ctx.lineWidth   = cr.width * inv;
            ctx.shadowColor = '#aaddff';
            ctx.shadowBlur  = 7;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();
 
            for (const br of cr.branches) {
                const brLen = cr.len * br.splitAt * Math.min(p * 3, 1);
                const bsx   = this.x + Math.cos(cr.angle) * brLen;
                const bsy   = this.y + Math.sin(cr.angle) * brLen;
                const bex   = bsx + Math.cos(br.angle) * br.len * inv;
                const bey   = bsy + Math.sin(br.angle) * br.len * inv;
                ctx.globalAlpha = inv * 0.55;
                ctx.lineWidth   = cr.width * 0.6 * inv;
                ctx.beginPath();
                ctx.moveTo(bsx, bsy);
                ctx.lineTo(bex, bey);
                ctx.stroke();
            }
        }
 
        // ── Partículas sendo puxadas para o centro ────────────
        const elapsed = p * (this.duration / 1000);
        for (const pt of this.particles) {
            if (p < pt.delay) continue;
            const ptP    = (p - pt.delay) / (1 - pt.delay);
            const dist   = pt.startDist * (1 - ptP);      // vai diminuindo (puxando)
            const px     = this.x + Math.cos(pt.angle) * dist;
            const py     = this.y + Math.sin(pt.angle) * dist;
            const alpha  = (1 - ptP) * 0.8 * cl;
 
            ctx.globalAlpha = alpha;
            ctx.fillStyle   = ptP < 0.5 ? '#ddeeff' : '#6699ff';
            ctx.shadowColor = '#aaddff';
            ctx.shadowBlur  = 5;
            ctx.beginPath();
            ctx.arc(px, py, pt.size * (1 - ptP * 0.5), 0, Math.PI * 2);
            ctx.fill();
        }
 
        ctx.restore();
    }
}
 
 
// ============================================================
// PASSO 1-B — effects.js
// Momento de release: corpo trinca + freeze 0.3s
// ============================================================
 
export class EmmaReleaseEffect extends Effect {
    constructor(x, y, chargeLevel) {
        super('emmaRelease', x, y, 500);
        this.chargeLevel = Math.min(chargeLevel, 1);
        // Fissuras saindo do corpo ao travar
        this.fissures = Array.from({ length: 12 }, () => ({
            angle: Math.random() * Math.PI * 2,
            len:   20 + Math.random() * 40 * chargeLevel,
            width: 1 + Math.random() * 2 * chargeLevel,
            delay: Math.random() * 0.15,
        }));
    }
 
    draw(ctx) {
        const p   = this.getProgress();
        const inv = 1 - p;
        const cl  = this.chargeLevel;
 
        ctx.save();
        ctx.lineCap = 'round';
 
        // ── Flash de tela (breve, nos primeiros 10%) ──────────
        if (p < 0.1) {
            const fp    = p / 0.1;
            const flashR = 50 + cl * 40;
            const fGrad  = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, flashR);
            fGrad.addColorStop(0,   `rgba(255,255,255,${(1-fp) * 0.9})`);
            fGrad.addColorStop(0.4, `rgba(150,220,255,${(1-fp) * 0.7})`);
            fGrad.addColorStop(1,    'rgba(80,140,255,0)');
            ctx.globalAlpha = 1;
            ctx.fillStyle   = fGrad;
            ctx.beginPath();
            ctx.arc(this.x, this.y, flashR, 0, Math.PI * 2);
            ctx.fill();
        }
 
        // ── Corpo se fragmentando (placas geométricas) ────────
        if (p >= 0.08 && p < 0.6) {
            const fragP = (p - 0.08) / 0.52;
            const numFrags = 8;
            for (let i = 0; i < numFrags; i++) {
                const a    = (i / numFrags) * Math.PI * 2;
                const dist = fragP * (15 + cl * 20);
                const fx   = this.x + Math.cos(a) * dist;
                const fy   = this.y + Math.sin(a) * dist;
                const sz   = (8 + cl * 6) * (1 - fragP * 0.7);
                const alpha = (1 - fragP) * 0.85;
 
                ctx.globalAlpha = alpha;
                ctx.save();
                ctx.translate(fx, fy);
                ctx.rotate(a + fragP * Math.PI);
                ctx.fillStyle   = `rgba(200,230,255,${alpha * 0.7})`;
                ctx.strokeStyle = `rgba(100,180,255,${alpha})`;
                ctx.lineWidth   = 1;
                ctx.shadowColor = '#aaddff';
                ctx.shadowBlur  = 8;
                // Placa geométrica (losango)
                ctx.beginPath();
                ctx.moveTo(0,    -sz);
                ctx.lineTo(sz*0.6, 0);
                ctx.lineTo(0,     sz);
                ctx.lineTo(-sz*0.6, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
            }
        }
 
        // ── Fissuras saindo do centro ─────────────────────────
        for (const fs of this.fissures) {
            if (p < fs.delay) continue;
            const fsP  = Math.min((p - fs.delay) / 0.4, 1);
            const len  = fs.len * fsP;
            const ex   = this.x + Math.cos(fs.angle) * len;
            const ey   = this.y + Math.sin(fs.angle) * len;
            const alpha = (1 - p) * 0.9;
 
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = fsP < 0.3 ? '#ffffff' : '#88bbff';
            ctx.lineWidth   = fs.width * (1 - p);
            ctx.shadowColor = '#aaddff';
            ctx.shadowBlur  = 9;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();
        }
 
        ctx.restore();
    }
}
 
 
// ============================================================
// PASSO 1-C — effects.js
// Explosão prismática direcional (fragmentos cortando o espaço)
// ============================================================
 
export class EmmaPrismaticExplosionEffect extends Effect {
    constructor(x, y, chargeLevel, radius) {
        super('emmaPrismatic', x, y, 900);
        this.chargeLevel = Math.min(chargeLevel, 1);
        this.radius      = radius;
        const cl         = chargeLevel;
 
        // Fragmentos cristalinos direcionais (lâminas geométricas)
        const numShards = Math.floor(12 + cl * 16); // 12→28 fragmentos
        this.shards = Array.from({ length: numShards }, (_, i) => ({
            angle:    (i / numShards) * Math.PI * 2 + (Math.random() - 0.5) * 0.3,
            speed:    180 + Math.random() * 120 * cl,
            len:      18 + Math.random() * 22 * cl,
            width:    1.5 + Math.random() * 2 * cl,
            delay:    Math.random() * 0.12,
            fade:     0.6 + Math.random() * 0.4,
            // Cor: varia entre branco, azul frio e índigo
            color:    Math.random() > 0.5 ? '#ddeeff' : '#7aabff',
        }));
 
        // Fendas de energia cristalina (rasgos no espaço)
        this.rifts = Array.from({ length: Math.floor(4 + cl * 4) }, () => ({
            angle:    Math.random() * Math.PI * 2,
            dist:     20 + Math.random() * radius * 0.6,
            len:      25 + Math.random() * 35,
            width:    2  + Math.random() * 3,
            delay:    0.05 + Math.random() * 0.2,
        }));
 
        // Ondas de refração de luz (anéis)
        this.waves = [0, 0.12, 0.24].map(d => ({ delay: d }));
 
        // Eco de explosões secundárias (só com overcharge cl > 0.8)
        this.echos = cl > 0.8 ? Array.from({ length: 4 }, () => ({
            angle:  Math.random() * Math.PI * 2,
            dist:   radius * (0.4 + Math.random() * 0.4),
            delay:  0.3 + Math.random() * 0.3,
            radius: 15 + Math.random() * 20,
        })) : [];
 
        // Partículas cristalinas residuais
        this.crystals = Array.from({ length: Math.floor(20 + cl * 20) }, () => ({
            x:     x + (Math.random() - 0.5) * radius * 1.5,
            y:     y + (Math.random() - 0.5) * radius * 1.5,
            vy:    -(10 + Math.random() * 30),
            vx:    (Math.random() - 0.5) * 20,
            size:  1.5 + Math.random() * 2.5,
            delay: 0.1 + Math.random() * 0.4,
            color: Math.random() > 0.5 ? '#ddeeff' : '#aaccff',
        }));
    }
 
    draw(ctx) {
        const p   = this.getProgress();
        const inv = 1 - p;
        const cl  = this.chargeLevel;
        const now = Date.now();
 
        ctx.save();
        ctx.lineCap = 'round';
 
        // ── Flash de impacto prismático ───────────────────────
        if (p < 0.2) {
            const fp    = p / 0.2;
            const flashR = this.radius * 0.7 * fp;
            const fGrad  = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, flashR);
            fGrad.addColorStop(0,   `rgba(255,255,255,${(1-fp)*0.95})`);
            fGrad.addColorStop(0.3, `rgba(180,220,255,${(1-fp)*0.8})`);
            fGrad.addColorStop(1,    'rgba(80,140,255,0)');
            ctx.globalAlpha = 1;
            ctx.fillStyle   = fGrad;
            ctx.shadowBlur  = 0;
            ctx.beginPath();
            ctx.arc(this.x, this.y, flashR, 0, Math.PI * 2);
            ctx.fill();
        }
 
        // ── Ondas circulares de refração ──────────────────────
        for (const wv of this.waves) {
            if (p < wv.delay) continue;
            const wP  = Math.min((p - wv.delay) / 0.5, 1);
            const wR  = this.radius * wP;
            const wA  = (1 - wP) * 0.55;
            ctx.globalAlpha = wA;
            ctx.strokeStyle = '#88ccff';
            ctx.lineWidth   = 2.5 * (1 - wP);
            ctx.shadowColor = '#4488ff';
            ctx.shadowBlur  = 10;
            ctx.beginPath();
            ctx.arc(this.x, this.y, wR, 0, Math.PI * 2);
            ctx.stroke();
        }
 
        // ── Fragmentos cristalinos (lâminas geométricas) ──────
        for (const sh of this.shards) {
            if (p < sh.delay) continue;
            const shP  = (p - sh.delay) / sh.fade;
            if (shP > 1) continue;
            const dist = sh.speed * (p - sh.delay);
            const sx   = this.x + Math.cos(sh.angle) * dist;
            const sy   = this.y + Math.sin(sh.angle) * dist;
            const ex   = sx + Math.cos(sh.angle) * sh.len * (1 - shP * 0.3);
            const ey   = sy + Math.sin(sh.angle) * sh.len * (1 - shP * 0.3);
            const alpha = (1 - shP) * 0.9;
 
            // Linha principal do fragmento (lâmina)
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = sh.color;
            ctx.lineWidth   = sh.width * (1 - shP * 0.5);
            ctx.shadowColor = '#aaddff';
            ctx.shadowBlur  = 8;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(ex, ey);
            ctx.stroke();
 
            // Brilho na ponta
            ctx.globalAlpha = alpha * 0.7;
            ctx.fillStyle   = '#ffffff';
            ctx.shadowBlur  = 5;
            ctx.beginPath();
            ctx.arc(ex, ey, sh.width * 0.8 * (1 - shP), 0, Math.PI * 2);
            ctx.fill();
        }
 
        // ── Fendas de energia cristalina (rasgos no espaço) ──
        for (const rf of this.rifts) {
            if (p < rf.delay) continue;
            const rfP  = Math.min((p - rf.delay) / 0.5, 1);
            const alpha = (1 - rfP) * 0.75;
            const rx   = this.x + Math.cos(rf.angle) * rf.dist;
            const ry   = this.y + Math.sin(rf.angle) * rf.dist;
            const perpA = rf.angle + Math.PI / 2;
            const rLen  = rf.len * Math.min(rfP * 3, 1);
 
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = '#cceeff';
            ctx.lineWidth   = rf.width * (1 - rfP);
            ctx.shadowColor = '#7aabff';
            ctx.shadowBlur  = 12;
            ctx.beginPath();
            ctx.moveTo(rx - Math.cos(perpA) * rLen / 2, ry - Math.sin(perpA) * rLen / 2);
            ctx.lineTo(rx + Math.cos(perpA) * rLen / 2, ry + Math.sin(perpA) * rLen / 2);
            ctx.stroke();
        }
 
        // ── Ecos de explosão secundária (overcharge) ──────────
        for (const ec of this.echos) {
            if (p < ec.delay) continue;
            const ecP  = Math.min((p - ec.delay) / 0.3, 1);
            const ecR  = ec.radius * ecP;
            const ecA  = (1 - ecP) * 0.7;
            const ecX  = this.x + Math.cos(ec.angle) * ec.dist;
            const ecY  = this.y + Math.sin(ec.angle) * ec.dist;
 
            const ecGrad = ctx.createRadialGradient(ecX, ecY, 0, ecX, ecY, ecR);
            ecGrad.addColorStop(0,   `rgba(200,230,255,${ecA * 0.8})`);
            ecGrad.addColorStop(1,    'rgba(80,140,255,0)');
            ctx.globalAlpha = 1;
            ctx.fillStyle   = ecGrad;
            ctx.shadowBlur  = 0;
            ctx.beginPath();
            ctx.arc(ecX, ecY, ecR, 0, Math.PI * 2);
            ctx.fill();
 
            ctx.globalAlpha = ecA;
            ctx.strokeStyle = '#aaddff';
            ctx.lineWidth   = 1.5 * (1 - ecP);
            ctx.shadowColor = '#4488ff';
            ctx.shadowBlur  = 7;
            ctx.beginPath();
            ctx.arc(ecX, ecY, ecR, 0, Math.PI * 2);
            ctx.stroke();
        }
 
        // ── Partículas cristalinas residuais (sobem lentamente)
        const elapsed = p * (this.duration / 1000);
        for (const cr of this.crystals) {
            if (p < cr.delay) continue;
            const crE  = elapsed - cr.delay * (this.duration / 1000);
            const crP  = crE / ((this.duration / 1000) * 0.85);
            if (crP > 1) continue;
            const px   = cr.x + cr.vx * crE;
            const py   = cr.y + cr.vy * crE;
            const alpha = (1 - crP) * 0.8;
 
            ctx.globalAlpha = alpha;
            ctx.fillStyle   = cr.color;
            ctx.shadowColor = '#aaddff';
            ctx.shadowBlur  = 5;
            ctx.beginPath();
            ctx.arc(px, py, cr.size * (1 - crP * 0.4), 0, Math.PI * 2);
            ctx.fill();
        }
 
        ctx.restore();
    }
}

export class NightcrawlerBamfEffect extends Effect {
    constructor(x, y) {
        super('nightcrawlerBamf', x, y, 320);
 
        // "Explosão" de fumaça: vários puffs com posição aleatória
        this.puffs = Array.from({ length: 7 }, (_, i) => ({
            angle:  (i / 7) * Math.PI * 2 + (Math.random() - 0.5) * 0.5,
            dist:   8  + Math.random() * 18,
            size:   10 + Math.random() * 12,
            wobble: Math.random() * Math.PI * 2,
        }));
 
        // Raios de impacto estilo quadrinhos (linhas grossas + finas alternadas)
        this.rays = Array.from({ length: 8 }, (_, i) => ({
            angle:  (i / 8) * Math.PI * 2,
            len:    20 + Math.random() * 20,
            width:  i % 2 === 0 ? 3 : 1.2,
            color:  i % 2 === 0 ? '#330066' : '#8833cc',
        }));
 
        // Texto BAMF! (estilo balão de quadrinho)
        this.showText = true;
    }
 
    draw(ctx) {
        const p   = this.getProgress();
        const inv = 1 - p;
 
        ctx.save();
 
        // ── Raios de impacto (saem do centro, estilo HQ) ──────
        if (p < 0.45) {
            const rayP = p / 0.45;
            ctx.lineCap = 'round';
            for (const ray of this.rays) {
                const len   = ray.len * rayP;
                const alpha = (1 - rayP) * 0.9;
                ctx.globalAlpha = alpha;
                ctx.strokeStyle = ray.color;
                ctx.lineWidth   = ray.width * (1 - rayP * 0.5);
                ctx.shadowColor = '#6600cc';
                ctx.shadowBlur  = 6;
                ctx.beginPath();
                ctx.moveTo(this.x, this.y);
                ctx.lineTo(
                    this.x + Math.cos(ray.angle) * len,
                    this.y + Math.sin(ray.angle) * len
                );
                ctx.stroke();
            }
        }
 
        // ── Puffs de fumaça roxa/preta (expande e some) ───────
        for (const pf of this.puffs) {
            const px     = this.x + Math.cos(pf.angle) * pf.dist * (0.3 + p * 0.7);
            const py     = this.y + Math.sin(pf.angle) * pf.dist * (0.3 + p * 0.7);
            const radius = pf.size * (0.4 + p * 0.6);
            const alpha  = inv * 0.75;
 
            const wobble = Math.sin(pf.wobble + p * 8) * 0.15;
 
            const grad = ctx.createRadialGradient(px, py, 0, px, py, radius);
            grad.addColorStop(0,   `rgba(30, 0, 50, ${alpha})`);
            grad.addColorStop(0.5, `rgba(80, 0, 130, ${alpha * 0.7})`);
            grad.addColorStop(1,   `rgba(50, 0, 80, 0)`);
 
            ctx.globalAlpha = 1;
            ctx.fillStyle   = grad;
            ctx.shadowBlur  = 0;
            ctx.beginPath();
            ctx.ellipse(px, py, radius * (1 + wobble), radius * (1 - wobble * 0.5), pf.angle, 0, Math.PI * 2);
            ctx.fill();
        }
 
        // ── Núcleo central escuro ─────────────────────────────
        if (p < 0.3) {
            const coreP = p / 0.3;
            ctx.globalAlpha = (1 - coreP) * 0.85;
            const cGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 16 * (1 - coreP));
            cGrad.addColorStop(0, 'rgba(10,  0, 20, 0.95)');
            cGrad.addColorStop(1, 'rgba(60,  0, 100, 0)');
            ctx.fillStyle = cGrad;
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.arc(this.x, this.y, 16 * (1 - coreP * 0.5), 0, Math.PI * 2);
            ctx.fill();
        }
 
        // ── Texto "BAMF!" estilo quadrinho ────────────────────
        if (this.showText && p < 0.5) {
            const textP = p / 0.5;
            const scale = 0.6 + textP * 0.6;      // cresce
            const alpha = 1 - textP * 0.8;
 
            ctx.globalAlpha = alpha;
            ctx.save();
            ctx.translate(this.x, this.y - 22);
            ctx.scale(scale, scale);
 
            // Fundo do balão (amarelo quadrinhos)
            ctx.fillStyle   = `rgba(255, 220, 0, ${alpha * 0.9})`;
            ctx.strokeStyle = `rgba(30, 0, 60, ${alpha})`;
            ctx.lineWidth   = 2.5;
            ctx.shadowColor = 'rgba(100,0,200,0.5)';
            ctx.shadowBlur  = 8;
            const tw = 44, th = 18;
            ctx.beginPath();
            ctx.roundRect(-tw / 2, -th / 2, tw, th, 5);
            ctx.fill();
            ctx.stroke();
 
            // Texto
            ctx.fillStyle = `rgba(30, 0, 60, ${alpha})`;
            ctx.font      = 'bold 13px Arial Black, Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.shadowBlur = 0;
            ctx.fillText('BAMF!', 0, 0);
 
            ctx.restore();
        }
 
        ctx.restore();
    }
}
 
 
// ============================================================
// PASSO 1-B — effects.js (cole logo abaixo)
// Traço de corte piscando no ar: branco ou azul-claro, estilo elétrico
// ============================================================
 
export class NightcrawlerSlashEffect extends Effect {
    constructor(x, y, targetX, targetY, isBlue = false) {
        super('nightcrawlerSlash', x, y, 280);
        this.angle  = Math.atan2(targetY - y, targetX - x);
        this.isBlue = isBlue;
 
        // Trilha azul leve atrás do corte
        this.trailSegments = Array.from({ length: 5 }, (_, i) => ({
            offset: -i * 8,             // atrás do traço principal
            alpha:  0.7 - i * 0.12,
            width:  2.5 - i * 0.4,
        }));
 
        // Brilho elétrico nos extremos
        this.sparks = Array.from({ length: 4 }, () => ({
            side:   Math.random() > 0.5 ? 1 : -1,
            pos:    0.3 + Math.random() * 0.7,   // posição ao longo do traço
            len:    4 + Math.random() * 6,
            angle:  (Math.random() - 0.5) * Math.PI * 0.6,
        }));
    }
 
    draw(ctx) {
        const p    = this.getProgress();
        const inv  = 1 - p;
        const len  = 42 + p * 12;
        const mainColor = this.isBlue ? '#88ddff' : '#ffffff';
        const glowColor = this.isBlue ? '#0099cc' : '#ccddff';
 
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.lineCap = 'round';
 
        // ── Trilha azul leve (atrás do traço) ─────────────────
        for (const seg of this.trailSegments) {
            ctx.globalAlpha = seg.alpha * inv * 0.5;
            ctx.strokeStyle = '#3399cc';
            ctx.lineWidth   = seg.width * inv;
            ctx.shadowColor = '#006699';
            ctx.shadowBlur  = 4;
            ctx.beginPath();
            ctx.moveTo(-len / 2 + seg.offset, 0);
            ctx.lineTo(len / 2 + seg.offset, 0);
            ctx.stroke();
        }
 
        // ── Brilho externo (glow) ─────────────────────────────
        ctx.globalAlpha = inv * 0.35;
        ctx.strokeStyle = glowColor;
        ctx.lineWidth   = 10 * inv;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur  = 14;
        ctx.beginPath();
        ctx.moveTo(-len / 2, 0);
        ctx.lineTo(len / 2, 0);
        ctx.stroke();
 
        // ── Traço principal ───────────────────────────────────
        ctx.globalAlpha = inv * 0.95;
        ctx.strokeStyle = mainColor;
        ctx.lineWidth   = 3.5 * (1 - p * 0.6);
        ctx.shadowColor = glowColor;
        ctx.shadowBlur  = 10;
        ctx.beginPath();
        ctx.moveTo(-len / 2, 0);
        ctx.lineTo(len / 2, 0);
        ctx.stroke();
 
        // ── Núcleo branco brilhante central ───────────────────
        ctx.globalAlpha = inv * 0.85;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth   = 1.5 * inv;
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur  = 8;
        ctx.beginPath();
        ctx.moveTo(-len * 0.4, 0);
        ctx.lineTo(len * 0.4, 0);
        ctx.stroke();
 
        // ── Brilhos elétricos piscando nos extremos ───────────
        if (p < 0.55) {
            const flashAlpha = (1 - p / 0.55) * 0.9;
            ctx.globalAlpha = flashAlpha;
            ctx.strokeStyle = this.isBlue ? '#aaeeff' : '#ffffff';
            ctx.lineWidth   = 1;
            ctx.shadowBlur  = 5;
            for (const sp of this.sparks) {
                const sx = -len / 2 + sp.pos * len;
                const sy = 0;
                const ex = sx + Math.cos(sp.angle + Math.PI / 2 * sp.side) * sp.len;
                const ey = sy + Math.sin(sp.angle + Math.PI / 2 * sp.side) * sp.len;
                ctx.beginPath();
                ctx.moveTo(sx, sy);
                ctx.lineTo(ex, ey);
                ctx.stroke();
            }
        }
 
        ctx.restore();
    }
}
 

// Efeito de implosão (esfera sendo sugada antes de explodir)
export class ImplosionSuckEffect extends Effect {
    constructor(x, y, radius) {
        super('implosionSuck', x, y, 400);
        this.maxRadius = radius;
        this.lines = Array.from({ length: 12 }, (_, i) => ({
            angle: (i / 12) * Math.PI * 2,
            startDist: radius * (0.4 + Math.random() * 0.6),
        }));
    }
 
    draw(ctx) {
        const p   = this.getProgress();
        const inv = 1 - p;
        ctx.save();
 
        // Esfera comprimida escura com rachaduras laranja
        const coreR = this.maxRadius * 0.35 * (1 - p * 0.5);
        const cGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, coreR);
        cGrad.addColorStop(0,   `rgba(20,10,0,${inv * 0.9})`);
        cGrad.addColorStop(0.6, `rgba(80,30,0,${inv * 0.7})`);
        cGrad.addColorStop(1,   `rgba(180,80,0,0)`);
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, coreR, 0, Math.PI * 2);
        ctx.fill();
 
        // Linhas sendo sugadas para o centro
        ctx.lineCap = 'round';
        for (const ln of this.lines) {
            const dist  = ln.startDist * (1 - p * 0.9);
            const alpha = inv * 0.8;
            const sx    = this.x + Math.cos(ln.angle) * dist;
            const sy    = this.y + Math.sin(ln.angle) * dist;
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = p < 0.4 ? '#ff8800' : '#ffcc44';
            ctx.lineWidth   = 1.5 * inv;
            ctx.shadowColor = '#ff6600';
            ctx.shadowBlur  = 8;
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(this.x, this.y);
            ctx.stroke();
        }
 
        ctx.restore();
    }
}
 
// Efeito de cristal de gelo crescendo no chão
export class IceCrystalGrowEffect extends Effect {
    constructor(x, y, stackLevel) {
        super('iceCrystalGrow', x, y, 800 + stackLevel * 200);
        this.stackLevel = Math.min(stackLevel, 3);
        this.crystals   = Array.from({ length: 4 + stackLevel * 2 }, () => ({
            angle:  Math.random() * Math.PI * 2,
            len:    12 + Math.random() * 14 * stackLevel,
            width:  1.5 + Math.random() * 2,
            delay:  Math.random() * 0.3,
        }));
    }
 
    draw(ctx) {
        const p   = this.getProgress();
        const inv = 1 - p;
        ctx.save();
        ctx.lineCap = 'round';
 
        // Chão congelado (círculo translúcido azul)
        const floorR = 20 + this.stackLevel * 12;
        const fGrad  = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, floorR);
        fGrad.addColorStop(0,   `rgba(150,220,255,${inv * 0.3 * (p < 0.2 ? p / 0.2 : 1)})`);
        fGrad.addColorStop(1,   `rgba(80,160,220,0)`);
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, floorR, 0, Math.PI * 2);
        ctx.fill();
 
        // Cristais crescendo
        for (const cr of this.crystals) {
            if (p < cr.delay) continue;
            const growP = Math.min((p - cr.delay) / 0.4, 1);
            const shrinkP = p > 0.7 ? (p - 0.7) / 0.3 : 0;
            const len   = cr.len * growP * (1 - shrinkP);
            const alpha = (1 - shrinkP) * 0.85;
            const ex    = this.x + Math.cos(cr.angle) * len;
            const ey    = this.y + Math.sin(cr.angle) * len;
 
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = this.stackLevel >= 3 ? '#ddeeff' : '#aaddff';
            ctx.lineWidth   = cr.width * (1 - shrinkP);
            ctx.shadowColor = '#88ccff';
            ctx.shadowBlur  = 8;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();
        }
 
        ctx.restore();
    }
}
 
 // ============================================================
 // PASSO 2 — effects.js (cole no final)
 // 3 novos efeitos visuais da Wanda
 // ============================================================
  
 // ── Feixe escarlate do ataque básico ─────────────────────────
export class WandaScarletBeamEffect extends Effect {
     constructor(startX, startY, endX, endY) {
         super('wandaScarletBeam', startX, startY, 260);
         this.endX  = endX;
         this.endY  = endY;
         this.perp  = Math.atan2(endY - startY, endX - startX) + Math.PI / 2;
  
         // Partículas de magia ao longo do feixe
         this.sparks = Array.from({ length: 14 }, () => ({
             t:      Math.random(),
             offX:   (Math.random() - 0.5) * 8,
             offY:   (Math.random() - 0.5) * 8,
             size:   1.2 + Math.random() * 2,
             delay:  Math.random() * 0.3,
             twinkle: Math.random() * Math.PI * 2,
         }));
     }
  
     draw(ctx) {
         const p   = this.getProgress();
         const inv = 1 - p;
         const sx  = this.x, sy = this.y;
         const ex  = this.endX, ey = this.endY;
  
         ctx.save();
         ctx.lineCap = 'round';
  
         // Halo externo vermelho difuso
         ctx.globalAlpha = inv * 0.18;
         ctx.strokeStyle = 'rgba(200, 0, 40, 1)';
         ctx.lineWidth   = 20;
         ctx.shadowColor = '#cc0022';
         ctx.shadowBlur  = 20;
         ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey);
         ctx.stroke();
  
         // Camada vermelha principal
         ctx.globalAlpha = inv * 0.7;
         ctx.strokeStyle = '#ff1133';
         ctx.lineWidth   = 6;
         ctx.shadowBlur  = 14;
         ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey);
         ctx.stroke();
  
         // Núcleo branco-vermelho fino
         ctx.globalAlpha = inv * 0.95;
         ctx.strokeStyle = '#ffe0e8';
         ctx.lineWidth   = 2;
         ctx.shadowColor = '#ffffff';
         ctx.shadowBlur  = 8;
         ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey);
         ctx.stroke();
  
         // Partículas de magia cintilando ao longo do feixe
         const perp = this.perp;
         for (const sp of this.sparks) {
             if (p < sp.delay) continue;
             const fadeP  = (p - sp.delay) / (1 - sp.delay);
             const alpha  = (1 - fadeP) * (0.5 + 0.5 * Math.sin(sp.twinkle + p * 20)) * 0.85;
             if (alpha <= 0) continue;
             const px = sx + (ex - sx) * sp.t + Math.cos(perp) * sp.offX;
             const py = sy + (ey - sy) * sp.t + Math.sin(perp) * sp.offY;
             ctx.globalAlpha = alpha;
             ctx.fillStyle   = fadeP < 0.4 ? '#ffaacc' : '#ff1133';
             ctx.shadowColor = '#ff0022';
             ctx.shadowBlur  = 5;
             ctx.beginPath(); ctx.arc(px, py, sp.size * (1 - fadeP * 0.5), 0, Math.PI * 2);
             ctx.fill();
         }
  
         // Glow residual na origem (mão de Wanda)
         const handGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, 14 + inv * 8);
         handGrad.addColorStop(0,   `rgba(255, 50, 80, ${inv * 0.8})`);
         handGrad.addColorStop(1,   'rgba(180, 0, 30, 0)');
         ctx.globalAlpha = 1;
         ctx.fillStyle   = handGrad;
         ctx.shadowBlur  = 0;
         ctx.beginPath(); ctx.arc(sx, sy, 14 + inv * 8, 0, Math.PI * 2);
         ctx.fill();
  
         ctx.restore();
     }
 }
  
 // ── Partícula de caos vermelha (usada em vários momentos) ────
export class WandaChaosParticleEffect extends Effect {
     constructor(x, y, isBurst = false) {
         super('wandaChaosParticle', x, y, isBurst ? 450 : 300);
         this.isBurst = isBurst;
         const count  = isBurst ? 12 : 5;
         this.particles = Array.from({ length: count }, () => ({
             angle:  Math.random() * Math.PI * 2,
             speed:  isBurst ? (50 + Math.random() * 80) : (20 + Math.random() * 35),
             size:   1.5 + Math.random() * 2.5,
             delay:  Math.random() * 0.2,
             color:  Math.random() > 0.5 ? '#ff2244' : '#cc0033',
             swirl:  (Math.random() - 0.5) * 0.04,
         }));
     }
  
     draw(ctx) {
         const p   = this.getProgress();
         const inv = 1 - p;
         ctx.save();
  
         for (const pt of this.particles) {
             if (p < pt.delay) continue;
             const pp  = (p - pt.delay) / (1 - pt.delay);
             const ang = pt.angle + pt.swirl * pp * 60;
             const dist = pt.speed * pp;
             const px   = this.x + Math.cos(ang) * dist;
             const py   = this.y + Math.sin(ang) * dist;
             const alpha = (1 - pp) * 0.85;
  
             ctx.globalAlpha = alpha;
             ctx.fillStyle   = pp < 0.4 ? '#ffaacc' : pt.color;
             ctx.shadowColor = '#ff0022';
             ctx.shadowBlur  = 7;
             ctx.beginPath();
             ctx.arc(px, py, pt.size * (1 - pp * 0.5), 0, Math.PI * 2);
             ctx.fill();
         }
  
         // Flash central (apenas no burst)
         if (this.isBurst && p < 0.2) {
             const fp    = p / 0.2;
             const fGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 20 * (1 - fp));
             fGrad.addColorStop(0,   `rgba(255,80,100,${(1-fp)*0.8})`);
             fGrad.addColorStop(1,   'rgba(180,0,30,0)');
             ctx.globalAlpha = 1;
             ctx.fillStyle   = fGrad;
             ctx.shadowBlur  = 0;
             ctx.beginPath(); ctx.arc(this.x, this.y, 20 * (1 - fp), 0, Math.PI * 2);
             ctx.fill();
         }
  
         ctx.restore();
     }
 }
  
 // ── Distorção de realidade (onda + rachaduras vermelhas) ──────
export class WandaRealityDistortEffect extends Effect {
     constructor(x, y, radius) {
         super('wandaRealityDistort', x, y, 700);
         this.maxRadius = radius;
         this.cracks    = Array.from({ length: 8 }, () => ({
             angle:  Math.random() * Math.PI * 2,
             len:    15 + Math.random() * 30,
             width:  0.8 + Math.random() * 1.5,
             delay:  Math.random() * 0.2,
             branches: Math.random() > 0.5 ? [{
                 splitAt: 0.5 + Math.random() * 0.3,
                 angle:   Math.random() * Math.PI * 2,
                 len:     8 + Math.random() * 14,
             }] : [],
         }));
     }
  
     draw(ctx) {
         const p   = this.getProgress();
         const inv = 1 - p;
         ctx.save();
         ctx.lineCap = 'round';
  
         // Ondas circulares de energia escarlate
         for (let w = 0; w < 3; w++) {
             const wP  = Math.max(0, (p - w * 0.12));
             const wR  = this.maxRadius * wP * (1 + w * 0.2);
             const wA  = (1 - wP) * (1 - w * 0.3) * 0.6;
             if (wA <= 0 || wR <= 0) continue;
             ctx.globalAlpha = wA;
             ctx.strokeStyle = w === 0 ? '#ff1133' : '#cc0022';
             ctx.lineWidth   = 2.5 - w * 0.5;
             ctx.shadowColor = '#ff0022';
             ctx.shadowBlur  = 10;
             ctx.beginPath(); ctx.arc(this.x, this.y, wR, 0, Math.PI * 2);
             ctx.stroke();
         }
  
         // Flash central
         if (p < 0.25) {
             const fp    = p / 0.25;
             const fGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.maxRadius * 0.5 * fp);
             fGrad.addColorStop(0,   `rgba(255,80,100,${(1-fp)*0.85})`);
             fGrad.addColorStop(0.4, `rgba(200,0,30,${(1-fp)*0.6})`);
             fGrad.addColorStop(1,   'rgba(100,0,20,0)');
             ctx.globalAlpha = 1;
             ctx.fillStyle   = fGrad;
             ctx.shadowBlur  = 0;
             ctx.beginPath(); ctx.arc(this.x, this.y, this.maxRadius * 0.5 * fp, 0, Math.PI * 2);
             ctx.fill();
         }
  
         // Rachaduras na realidade
         for (const cr of this.cracks) {
             if (p < cr.delay) continue;
             const crP  = Math.min((p - cr.delay) / 0.4, 1);
             const shrink = p > 0.65 ? (p - 0.65) / 0.35 : 0;
             const len  = cr.len * crP * (1 - shrink);
             const alpha = (1 - shrink) * 0.85;
             const ex   = this.x + Math.cos(cr.angle) * len;
             const ey   = this.y + Math.sin(cr.angle) * len;
  
             ctx.globalAlpha = alpha;
             ctx.strokeStyle = crP < 0.3 ? '#ffaacc' : '#ff1133';
             ctx.lineWidth   = cr.width * (1 - shrink);
             ctx.shadowColor = '#ff0022';
             ctx.shadowBlur  = 7;
             ctx.beginPath(); ctx.moveTo(this.x, this.y); ctx.lineTo(ex, ey);
             ctx.stroke();
  
             for (const br of cr.branches) {
                 const brLen = cr.len * br.splitAt * crP;
                 const bsx   = this.x + Math.cos(cr.angle) * brLen;
                 const bsy   = this.y + Math.sin(cr.angle) * brLen;
                 const bex   = bsx + Math.cos(br.angle) * br.len * crP * (1 - shrink);
                 const bey   = bsy + Math.sin(br.angle) * br.len * crP * (1 - shrink);
                 ctx.globalAlpha = alpha * 0.6;
                 ctx.lineWidth   = cr.width * 0.6 * (1 - shrink);
                 ctx.beginPath(); ctx.moveTo(bsx, bsy); ctx.lineTo(bex, bey);
                 ctx.stroke();
             }
         }
  
         ctx.restore();
     }
 }
 

 export class UltronViralNetEffect extends Effect {
    constructor(x, y, radius, tier, totalMemory) {
        super('ultronViralNet', x, y, tier >= 4 ? 3200 : 1800);
        this.radius      = radius;
        this.tier        = tier;
        this.totalMemory = totalMemory;

        // Hexágonos do grid glitchado
        this.hexes = Array.from({ length: 12 + tier * 6 }, (_, i) => ({
            angle:  (i / (12 + tier * 6)) * Math.PI * 2 + Math.random() * 0.3,
            dist:   20 + Math.random() * radius * 0.85,
            size:   6  + Math.random() * 8,
            delay:  Math.random() * 0.25,
            glitch: Math.random() > 0.6,
        }));

        // Linhas de código percorrendo o chão
        this.codeLines = Array.from({ length: 8 + tier * 4 }, () => ({
            angle:  Math.random() * Math.PI * 2,
            len:    30 + Math.random() * radius * 0.7,
            speed:  0.6 + Math.random() * 0.8,
            delay:  Math.random() * 0.3,
            width:  0.8 + Math.random() * 1.2,
        }));

        // Raízes digitais entre inimigos (tier 2+)
        this.roots = tier >= 2 ? Array.from({ length: 5 + tier * 3 }, () => ({
            angle:    Math.random() * Math.PI * 2,
            dist1:    radius * (0.2 + Math.random() * 0.3),
            dist2:    radius * (0.5 + Math.random() * 0.4),
            curve:    (Math.random() - 0.5) * 40,
            delay:    Math.random() * 0.2,
            pulse:    Math.random() * Math.PI * 2,
        })) : [];

        // Silhueta do Ultron no chão (tier 4)
        this.showSilhouette = tier >= 4;
    }

    draw(ctx) {
        const p   = this.getProgress();
        const inv = 1 - p;
        const now = Date.now();
        const tier = this.tier;

        ctx.save();
        ctx.lineCap = 'round';

        // ── Círculo hexagonal base glitchado ──────────────
        const ringAlpha = p < 0.15 ? (p / 0.15) : (p > 0.85 ? (1 - p) / 0.15 : 1);
        ctx.globalAlpha = ringAlpha * 0.6;
        ctx.strokeStyle = tier >= 3 ? '#ff2200' : '#00ff66';
        ctx.lineWidth   = 2;
        ctx.shadowColor = tier >= 3 ? '#ff4400' : '#00ff44';
        ctx.shadowBlur  = 14;

        // Anel externo com glitch
        const glitchOff = Math.sin(now / 80) * (2 + tier * 1.5);
        ctx.beginPath();
        ctx.arc(this.x + glitchOff, this.y, this.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(this.x, this.y + glitchOff * 0.5, this.radius * 0.7, 0, Math.PI * 2);
        ctx.stroke();

        // ── Hexágonos do grid ─────────────────────────────
        for (const hx of this.hexes) {
            if (p < hx.delay) continue;
            const hp2    = Math.min((p - hx.delay) / 0.5, 1);
            const hAlpha = Math.min(hp2, inv) * 0.8;
            if (hAlpha <= 0) continue;

            const hx_x = this.x + Math.cos(hx.angle) * hx.dist;
            const hy_y = this.y + Math.sin(hx.angle) * hx.dist;
            const gOff  = hx.glitch ? Math.sin(now / 60 + hx.delay * 10) * 3 : 0;

            ctx.globalAlpha = hAlpha;
            ctx.strokeStyle = tier >= 2 ? '#33ff88' : '#00ee55';
            ctx.lineWidth   = 1;
            ctx.shadowBlur  = 6;

            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a  = (i / 6) * Math.PI * 2;
                const px = hx_x + gOff + Math.cos(a) * hx.size;
                const py = hy_y        + Math.sin(a) * hx.size;
                i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();

            // Preenche com verde escuro translúcido
            ctx.globalAlpha = hAlpha * 0.2;
            ctx.fillStyle   = '#00ff44';
            ctx.fill();
        }

        // ── Linhas de código percorrendo o chão ───────────
        for (const cl of this.codeLines) {
            if (p < cl.delay) continue;
            const clP   = ((p - cl.delay) * cl.speed) % 1;
            const alpha = Math.sin(clP * Math.PI) * inv * 0.75;
            const dist  = clP * cl.len;
            const cx    = this.x + Math.cos(cl.angle) * dist;
            const cy    = this.y + Math.sin(cl.angle) * dist;
            const ex    = cx + Math.cos(cl.angle) * 12;
            const ey    = cy + Math.sin(cl.angle) * 12;

            ctx.globalAlpha = alpha;
            ctx.strokeStyle = '#00ff88';
            ctx.lineWidth   = cl.width;
            ctx.shadowColor = '#00ff44';
            ctx.shadowBlur  = 5;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            // Ponto brilhante na frente
            ctx.fillStyle = '#aaffcc';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(ex, ey, cl.width * 1.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // ── Raízes digitais ligando pontos (tier 2+) ──────
        for (const rt of this.roots) {
            if (tier < 2 || p < rt.delay) continue;
            const rtP   = Math.min((p - rt.delay) / 0.6, 1);
            const alpha = Math.min(rtP, inv) * 0.65;
            const pulseA = 0.5 + 0.5 * Math.sin(rt.pulse + now / 120);

            const x1 = this.x + Math.cos(rt.angle) * rt.dist1;
            const y1 = this.y + Math.sin(rt.angle) * rt.dist1;
            const x2 = this.x + Math.cos(rt.angle) * rt.dist2;
            const y2 = this.y + Math.sin(rt.angle) * rt.dist2;
            const mx  = (x1 + x2) / 2 + Math.cos(rt.angle + Math.PI / 2) * rt.curve;
            const my  = (y1 + y2) / 2 + Math.sin(rt.angle + Math.PI / 2) * rt.curve;

            ctx.globalAlpha = alpha * pulseA;
            ctx.strokeStyle = '#00ffaa';
            ctx.lineWidth   = 1.5;
            ctx.shadowColor = '#00ff88';
            ctx.shadowBlur  = 8;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.quadraticCurveTo(mx, my, x2, y2);
            ctx.stroke();

            // Pulso de energia viajando pela raiz
            const tPos = (now / 400) % 1;
            const t    = tPos;
            const px   = (1-t)*(1-t)*x1 + 2*(1-t)*t*mx + t*t*x2;
            const py   = (1-t)*(1-t)*y1 + 2*(1-t)*t*my + t*t*y2;
            ctx.globalAlpha = alpha;
            ctx.fillStyle   = '#aaffd4';
            ctx.shadowBlur  = 10;
            ctx.beginPath();
            ctx.arc(px, py, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        // ── Silhueta do Ultron no chão (tier 4) ──────────
        if (this.showSilhouette && p < 0.9) {
            const silAlpha = Math.min(p * 3, 1) * inv * 0.25;
            const pulseS   = 0.85 + 0.15 * Math.sin(now / 200);

            ctx.globalAlpha = silAlpha;
            ctx.strokeStyle = '#00ff44';
            ctx.lineWidth   = 1.5;
            ctx.shadowColor = '#00ff44';
            ctx.shadowBlur  = 16;

            // Círculo cabeça
            ctx.beginPath();
            ctx.arc(this.x, this.y - 18 * pulseS, 10, 0, Math.PI * 2);
            ctx.stroke();
            // Corpo
            ctx.beginPath();
            ctx.moveTo(this.x, this.y - 8 * pulseS);
            ctx.lineTo(this.x, this.y + 18 * pulseS);
            ctx.stroke();
            // Braços
            ctx.beginPath();
            ctx.moveTo(this.x - 14 * pulseS, this.y + 2);
            ctx.lineTo(this.x + 14 * pulseS, this.y + 2);
            ctx.stroke();
            // Pernas
            ctx.beginPath();
            ctx.moveTo(this.x, this.y + 18 * pulseS);
            ctx.lineTo(this.x - 8 * pulseS, this.y + 30 * pulseS);
            ctx.moveTo(this.x, this.y + 18 * pulseS);
            ctx.lineTo(this.x + 8 * pulseS, this.y + 30 * pulseS);
            ctx.stroke();
        }

        // ── Fumaça digital subindo (tier 3+) ─────────────
        if (tier >= 3) {
            for (let i = 0; i < 6; i++) {
                const fp  = ((p + i / 6) % 1);
                const fAlpha = Math.sin(fp * Math.PI) * inv * 0.45;
                const fAngle = (i / 6) * Math.PI * 2 + p * 2;
                const fDist  = this.radius * (0.3 + fp * 0.5);
                const fx     = this.x + Math.cos(fAngle) * fDist;
                const fy     = this.y + Math.sin(fAngle) * fDist - fp * 20;

                ctx.globalAlpha = fAlpha;
                ctx.fillStyle   = '#00ff66';
                ctx.shadowColor = '#00ff44';
                ctx.shadowBlur  = 5;
                ctx.beginPath();
                ctx.arc(fx, fy, 3 * (1 - fp), 0, Math.PI * 2);
                ctx.fill();
            }
        }

        ctx.restore();
    }
}

/**
 * UltronDroneSpawnEffect
 *
 * Animação completa de materialização de um Drone Sentinela do Ultron.
 * Duração total: 900 ms, dividida em 3 fases:
 *
 *  Fase 1 (0→35%) — "Chamada Digital"
 *    • Flash de energia verde saindo do Ultron em direção ao ponto de spawn
 *    • Círculos hexagonais se formando no chão (grid digital)
 *    • Linhas de código convergindo para o centro
 *
 *  Fase 2 (35→70%) — "Materialização"
 *    • O drone "monta" a si mesmo: peças surgem de fora para dentro
 *    • Anel de energia giratório encolhendo até o tamanho do drone
 *    • Glitch pulsante (frame-skip visual)
 *    • Partículas de dados voando ao redor
 *
 *  Fase 3 (70→100%) — "Online"
 *    • Olho vermelho acende com bloom
 *    • Onda de choque verde curta (EMP mini)
 *    • Texto "ONLINE" aparece e some
 *    • Brilho residual que decai
 */
export class UltronDroneSpawnEffect extends Effect {
    /**
     * @param {number} fromX  - X do Ultron (origem do raio)
     * @param {number} fromY  - Y do Ultron (origem do raio)
     * @param {number} toX    - X do ponto de spawn do drone
     * @param {number} toY    - Y do ponto de spawn do drone
     */
    constructor(fromX, fromY, toX, toY) {
        super('ultronDroneSpawn', toX, toY, 900);
 
        this.fromX = fromX;
        this.fromY = fromY;
 
        // Hexágonos de grid no chão (fase 1)
        this.hexes = Array.from({ length: 8 }, (_, i) => ({
            angle: (i / 8) * Math.PI * 2 + Math.random() * 0.4,
            dist:  12 + Math.random() * 22,
            size:  4 + Math.random() * 5,
            delay: Math.random() * 0.2,
        }));
 
        // Linhas de código convergindo (fase 1)
        this.codeLines = Array.from({ length: 10 }, () => ({
            angle:  Math.random() * Math.PI * 2,
            dist:   35 + Math.random() * 30,
            width:  0.7 + Math.random() * 0.8,
            delay:  Math.random() * 0.25,
        }));
 
        // Fragmentos "peças do drone" (fase 2)
        this.pieces = Array.from({ length: 7 }, (_, i) => ({
            angle:    (i / 7) * Math.PI * 2,
            startR:   28 + Math.random() * 16,
            endR:     6 + Math.random() * 4,
            size:     2.5 + Math.random() * 2,
            delay:    0.35 + Math.random() * 0.15,
        }));
 
        // Partículas de dados (fase 2)
        this.dataParticles = Array.from({ length: 12 }, (_, i) => ({
            angle:    Math.random() * Math.PI * 2,
            speed:    25 + Math.random() * 30,
            size:     1.5 + Math.random() * 2,
            delay:    0.35 + Math.random() * 0.2,
            life:     0.25 + Math.random() * 0.2,
            char:     ['0','1','?','>','<','|'][Math.floor(Math.random() * 6)],
        }));
 
        // Ângulo do anel giratório (fase 2)
        this._ringRot = 0;
 
        // Glitch offset cache
        this._glitchX = 0;
        this._glitchY = 0;
    }
 
    draw(ctx) {
        const p   = this.getProgress();   // 0 → 1
        const now = Date.now();
        const x   = this.x;
        const y   = this.y;
 
        ctx.save();
        ctx.lineCap  = 'round';
        ctx.lineJoin = 'round';
 
        // ════════════════════════════════════════════════════
        // FASE 1  (p: 0 → 0.35) — CHAMADA DIGITAL
        // ════════════════════════════════════════════════════
        if (p < 0.5) {
            const f1 = p / 0.35;  // 0→1 dentro da fase (permite overlap leve)
 
            // — Raio de energia do Ultron até o ponto de spawn —
            const rayProgress = Math.min(f1 * 1.4, 1);
            const rx  = this.fromX + (x - this.fromX) * rayProgress;
            const ry  = this.fromY + (y - this.fromY) * rayProgress;
            const rayAlpha = Math.sin(f1 * Math.PI) * 0.85;
 
            ctx.globalAlpha = rayAlpha;
            ctx.strokeStyle = '#00ff88';
            ctx.lineWidth   = 2.5;
            ctx.shadowColor = '#00ff44';
            ctx.shadowBlur  = 14;
            ctx.beginPath();
            ctx.moveTo(this.fromX, this.fromY);
            ctx.lineTo(rx, ry);
            ctx.stroke();
 
            // Ponto brilhante na frente do raio
            ctx.fillStyle  = '#aaffcc';
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.arc(rx, ry, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
 
            // — Hexágonos de grid no chão —
            for (const hx of this.hexes) {
                if (f1 < hx.delay) continue;
                const hP    = Math.min((f1 - hx.delay) / 0.5, 1);
                const hA    = Math.sin(hP * Math.PI) * 0.65;
                const hxX   = x + Math.cos(hx.angle) * hx.dist * hP;
                const hxY   = y + Math.sin(hx.angle) * hx.dist * hP;
 
                ctx.globalAlpha = hA;
                ctx.strokeStyle = '#00ee55';
                ctx.lineWidth   = 1;
                ctx.shadowColor = '#00ff44';
                ctx.shadowBlur  = 5;
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const a  = (i / 6) * Math.PI * 2;
                    const px = hxX + Math.cos(a) * hx.size;
                    const py = hxY + Math.sin(a) * hx.size;
                    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.stroke();
            }
 
            // — Linhas de código convergindo —
            for (const cl of this.codeLines) {
                if (f1 < cl.delay) continue;
                const clP   = Math.min((f1 - cl.delay) / 0.55, 1);
                const alpha = Math.sin(clP * Math.PI) * 0.7;
                const dist  = cl.dist * (1 - clP);
                const lx1   = x + Math.cos(cl.angle) * dist;
                const ly1   = y + Math.sin(cl.angle) * dist;
                const lx2   = x + Math.cos(cl.angle) * (dist - 10);
                const ly2   = y + Math.sin(cl.angle) * (dist - 10);
 
                ctx.globalAlpha = alpha;
                ctx.strokeStyle = '#33ffaa';
                ctx.lineWidth   = cl.width;
                ctx.shadowColor = '#00ff66';
                ctx.shadowBlur  = 4;
                ctx.beginPath();
                ctx.moveTo(lx1, ly1);
                ctx.lineTo(lx2, ly2);
                ctx.stroke();
            }
            ctx.shadowBlur = 0;
        }
 
        // ════════════════════════════════════════════════════
        // FASE 2  (p: 0.30 → 0.72) — MATERIALIZAÇÃO
        // ════════════════════════════════════════════════════
        if (p >= 0.30 && p < 0.80) {
            const f2 = (p - 0.30) / 0.42;  // 0→1
 
            // — Glitch offset —
            if (Math.random() < 0.12) {
                this._glitchX = (Math.random() - 0.5) * 5;
                this._glitchY = (Math.random() - 0.5) * 3;
            } else {
                this._glitchX *= 0.6;
                this._glitchY *= 0.6;
            }
            const gx = this._glitchX;
            const gy = this._glitchY;
 
            // — Anel giratório encolhendo —
            this._ringRot = (this._ringRot || 0) + 0.06;
            const ringR   = 30 * (1 - f2 * 0.72);
            const ringA   = Math.min(f2 * 2, 1) * (1 - Math.max(0, (f2 - 0.8) / 0.2));
 
            ctx.globalAlpha = ringA * 0.85;
            ctx.strokeStyle = '#00ffcc';
            ctx.lineWidth   = 2;
            ctx.shadowColor = '#00ff88';
            ctx.shadowBlur  = 12;
 
            // Duplo anel (girando em sentidos opostos)
            for (let r = 0; r < 2; r++) {
                const rot = this._ringRot * (r === 0 ? 1 : -1.4) + r * Math.PI / 6;
                ctx.beginPath();
                for (let i = 0; i <= 6; i++) {
                    const a  = rot + (i / 6) * Math.PI * 2;
                    const px = x + gx + Math.cos(a) * (ringR - r * 8);
                    const py = y + gy + Math.sin(a) * (ringR - r * 8);
                    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.stroke();
            }
            ctx.shadowBlur = 0;
 
            // — Peças do drone montando —
            ctx.shadowColor = '#00ff88';
            for (const pc of this.pieces) {
                if (f2 < pc.delay - 0.35) continue;
                const pcP  = Math.min((f2 - (pc.delay - 0.35)) / 0.5, 1);
                const dist = pc.startR + (pc.endR - pc.startR) * pcP;
                const px   = x + gx + Math.cos(pc.angle) * dist;
                const py   = y + gy + Math.sin(pc.angle) * dist;
                const pA   = Math.min(pcP * 2, 1) * 0.9;
 
                ctx.globalAlpha = pA;
                ctx.fillStyle   = '#00ffaa';
                ctx.shadowBlur  = 7;
                ctx.fillRect(px - pc.size / 2, py - pc.size / 2, pc.size, pc.size);
            }
            ctx.shadowBlur = 0;
 
            // — Partículas de dados voando —
            for (const dp of this.dataParticles) {
                if (f2 < dp.delay - 0.35) continue;
                const dpP  = Math.min((f2 - (dp.delay - 0.35)) / dp.life, 1);
                if (dpP >= 1) continue;
                const dist = dp.speed * dpP;
                const px   = x + Math.cos(dp.angle) * dist;
                const py   = y + Math.sin(dp.angle) * dist;
                const dpA  = Math.sin(dpP * Math.PI) * 0.8;
 
                ctx.globalAlpha = dpA;
                ctx.fillStyle   = '#aaffcc';
                ctx.font        = `bold ${Math.round(dp.size * 4)}px monospace`;
                ctx.textAlign   = 'center';
                ctx.fillText(dp.char, px, py);
            }
 
            // — Flash de montagem no centro —
            if (f2 > 0.6 && f2 < 0.95) {
                const flashP = (f2 - 0.6) / 0.35;
                const fA     = Math.sin(flashP * Math.PI) * 0.5;
                const fGrad  = ctx.createRadialGradient(x + gx, y + gy, 0, x + gx, y + gy, 22);
                fGrad.addColorStop(0, `rgba(180, 255, 220, ${fA})`);
                fGrad.addColorStop(1, 'rgba(0, 200, 100, 0)');
                ctx.globalAlpha = 1;
                ctx.fillStyle   = fGrad;
                ctx.beginPath();
                ctx.arc(x + gx, y + gy, 22, 0, Math.PI * 2);
                ctx.fill();
            }
        }
 
        // ════════════════════════════════════════════════════
        // FASE 3  (p: 0.68 → 1.0) — ONLINE
        // ════════════════════════════════════════════════════
        if (p >= 0.68) {
            const f3 = (p - 0.68) / 0.32;  // 0→1
 
            // — Onda de choque (EMP mini) —
            for (let w = 0; w < 2; w++) {
                const wP    = Math.max(0, f3 - w * 0.18);
                const wR    = 35 * Math.min(wP * 2.5, 1);
                const wA    = (1 - Math.min(wP * 1.5, 1)) * (0.7 - w * 0.2);
                if (wA <= 0 || wR <= 0) continue;
 
                ctx.globalAlpha = wA;
                ctx.strokeStyle = w === 0 ? '#00ffaa' : '#00cc66';
                ctx.lineWidth   = 2 - w * 0.5;
                ctx.shadowColor = '#00ff66';
                ctx.shadowBlur  = 10;
                ctx.beginPath();
                ctx.arc(x, y, wR, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.shadowBlur = 0;
 
            // — Olho vermelho acendendo —
            const eyeP  = Math.min(f3 * 2.5, 1);
            const eyeA  = eyeP * (1 - Math.max(0, (f3 - 0.7) / 0.3) * 0.6);
            const bloom = 8 + eyeP * 14;
            ctx.globalAlpha = eyeA;
            ctx.fillStyle   = `rgba(255, 30, 0, ${eyeP * 0.9})`;
            ctx.shadowColor = '#ff2200';
            ctx.shadowBlur  = bloom;
            ctx.beginPath();
            ctx.arc(x + 3, y, 5 * eyeP, 0, Math.PI * 2);
            ctx.fill();
 
            // Pupila interna brilhante
            ctx.fillStyle  = `rgba(255, 220, 100, ${eyeP * 0.8})`;
            ctx.shadowBlur = bloom * 0.5;
            ctx.beginPath();
            ctx.arc(x + 3, y, 2 * eyeP, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
 
            // — Texto "ONLINE" —
            const txtP  = Math.min(f3 * 3, 1);
            const txtA  = txtP * (1 - Math.max(0, (f3 - 0.55) / 0.45));
            if (txtA > 0.01) {
                ctx.globalAlpha = txtA;
                ctx.font        = 'bold 9px monospace';
                ctx.textAlign   = 'center';
                ctx.fillStyle   = '#00ffcc';
                ctx.shadowColor = '#00ff88';
                ctx.shadowBlur  = 8;
                ctx.fillText('ONLINE', x, y - 24 - txtP * 4);
                ctx.shadowBlur  = 0;
            }
 
            // — Brilho residual decaindo —
            const glowA = (1 - f3) * 0.35;
            if (glowA > 0.01) {
                const gGrad = ctx.createRadialGradient(x, y, 0, x, y, 20);
                gGrad.addColorStop(0, `rgba(0, 255, 150, ${glowA})`);
                gGrad.addColorStop(1, 'rgba(0, 200, 100, 0)');
                ctx.globalAlpha = 1;
                ctx.fillStyle   = gGrad;
                ctx.beginPath();
                ctx.arc(x, y, 20, 0, Math.PI * 2);
                ctx.fill();
            }
        }
 
        ctx.restore();
    }
}

export class LokiCloneSpawnEffect extends Effect {
    /**
     * @param {number} x  - centro X do clone
     * @param {number} y  - centro Y do clone
     * @param {number} w  - largura do clone (para escalar a silhueta)
     * @param {number} h  - altura do clone
     */
    constructor(x, y, w = 50, h = 50) {
        super('lokiCloneSpawn', x, y, 1100);
 
        this.w = w;
        this.h = h;
 
        // Runas nórdicas em espiral (fase 1)
        const runeChars = ['ᚠ','ᚢ','ᚦ','ᚨ','ᚱ','ᚲ','ᚷ','ᚹ','ᚺ','ᚾ','ᛁ','ᛃ','ᛇ','ᛈ','ᛉ','ᛊ','ᛏ','ᛒ','ᛖ','ᛗ','ᛚ','ᛜ','ᛞ','ᛟ'];
        this.runes = Array.from({ length: 14 }, (_, i) => ({
            char:    runeChars[Math.floor(Math.random() * runeChars.length)],
            angle:   (i / 14) * Math.PI * 2 + Math.random() * 0.3,
            startR:  55 + Math.random() * 25,
            size:    9 + Math.random() * 6,
            delay:   Math.random() * 0.18,
            rot:     (Math.random() - 0.5) * Math.PI,
            gold:    Math.random() > 0.5,  // dourado ou verde
        }));
 
        // Anéis de ilusão contraindo (fase 1)
        this.rings = [
            { startR: 70, delay: 0.00, color: [218, 165, 32] },   // dourado
            { startR: 52, delay: 0.07, color: [80,  200, 80]  },   // verde
            { startR: 36, delay: 0.14, color: [200, 160, 255] },   // lilás
        ];
 
        // Fragmentos de espelho (fase 2)
        this.shards = Array.from({ length: 18 }, (_, i) => ({
            angle:   (i / 18) * Math.PI * 2 + Math.random() * 0.35,
            dist:    20 + Math.random() * 38,
            size:    4  + Math.random() * 6,
            aspect:  0.3 + Math.random() * 0.5,
            rot:     Math.random() * Math.PI,
            delay:   0.25 + Math.random() * 0.22,
            speed:   0.8 + Math.random() * 0.6,
        }));
 
        // Raios de magia (fase 2)
        this.magicRays = Array.from({ length: 8 }, (_, i) => ({
            angle:   (i / 8) * Math.PI * 2,
            len:     28 + Math.random() * 22,
            width:   i % 2 === 0 ? 2 : 1,
            delay:   0.28 + Math.random() * 0.12,
        }));
 
        // Partículas de ilusão flutuando (fase 2-3)
        this.illusionParticles = Array.from({ length: 20 }, (_, i) => ({
            angle:   Math.random() * Math.PI * 2,
            dist:    10 + Math.random() * 40,
            vy:      -(0.8 + Math.random() * 1.2),  // sobem lentamente
            size:    1.5 + Math.random() * 2.5,
            delay:   0.3 + Math.random() * 0.3,
            life:    0.25 + Math.random() * 0.25,
            gold:    Math.random() > 0.4,
        }));
 
        // Glitch offset
        this._gx = 0;
        this._gy = 0;
    }
 
    draw(ctx) {
        const p   = this.getProgress();
        const inv = 1 - p;
        const now = Date.now();
        const x   = this.x;
        const y   = this.y;
        const hw  = this.w / 2;
        const hh  = this.h / 2;
 
        ctx.save();
        ctx.lineCap  = 'round';
        ctx.lineJoin = 'round';
 
        // ════════════════════════════════════════════════════
        // FASE 1  (p: 0 → 0.35) — ENGANO
        // ════════════════════════════════════════════════════
        if (p < 0.50) {
            const f1 = p / 0.35;
 
            // — Anéis de ilusão contraindo —
            for (const ring of this.rings) {
                if (p < ring.delay) continue;
                const rP = Math.min((p - ring.delay) / 0.30, 1);
                const r  = ring.startR * (1 - rP * 0.88);
                const rA = Math.sin(rP * Math.PI) * 0.75;
                if (rA <= 0 || r <= 0) continue;
 
                const [rc, gc, bc] = ring.color;
                ctx.globalAlpha = rA;
                ctx.strokeStyle = `rgb(${rc},${gc},${bc})`;
                ctx.lineWidth   = 2.5 * (1 - rP * 0.5);
                ctx.shadowColor = `rgb(${rc},${gc},${bc})`;
                ctx.shadowBlur  = 14;
                ctx.beginPath();
                ctx.arc(x, y, Math.max(r, 0.5), 0, Math.PI * 2);
                ctx.stroke();
                ctx.shadowBlur = 0;
            }
 
            // — Flash central de Asgard —
            if (p < 0.20) {
                const flashP = p / 0.20;
                const fA     = (1 - flashP) * 0.6;
                const fR     = 28 * (1 - flashP * 0.4);
                const fGrad  = ctx.createRadialGradient(x, y, 0, x, y, fR);
                fGrad.addColorStop(0,   `rgba(255, 245, 180, ${fA})`);
                fGrad.addColorStop(0.4, `rgba(200, 160, 40, ${fA * 0.7})`);
                fGrad.addColorStop(1,   'rgba(80, 180, 80, 0)');
                ctx.globalAlpha = 1;
                ctx.fillStyle   = fGrad;
                ctx.beginPath();
                ctx.arc(x, y, fR, 0, Math.PI * 2);
                ctx.fill();
            }
 
            // — Runas nórdicas em espiral —
            for (const rune of this.runes) {
                if (p < rune.delay) continue;
                const rP   = Math.min((p - rune.delay) / 0.30, 1);
                const dist = rune.startR * (1 - rP * 0.88);
                const rA   = Math.sin(rP * Math.PI) * 0.85;
                const rx   = x + Math.cos(rune.angle + rP * 0.6) * dist;
                const ry   = y + Math.sin(rune.angle + rP * 0.6) * dist;
 
                ctx.save();
                ctx.translate(rx, ry);
                ctx.rotate(rune.rot * (1 - rP));
                ctx.globalAlpha = rA;
                ctx.font        = `bold ${Math.round(rune.size)}px serif`;
                ctx.textAlign   = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle   = rune.gold
                    ? `rgba(218, 165, 32, ${rA})`
                    : `rgba(80, 200, 80, ${rA})`;
                ctx.shadowColor = rune.gold ? '#daa520' : '#50c850';
                ctx.shadowBlur  = 8;
                ctx.fillText(rune.char, 0, 0);
                ctx.shadowBlur  = 0;
                ctx.restore();
            }
        }
 
        // ════════════════════════════════════════════════════
        // FASE 2  (p: 0.22 → 0.78) — MATERIALIZAÇÃO
        // ════════════════════════════════════════════════════
        if (p >= 0.22 && p < 0.88) {
            const f2 = (p - 0.22) / 0.56;
 
            // — Glitch suave —
            if (Math.random() < 0.10) {
                this._gx = (Math.random() - 0.5) * 6;
                this._gy = (Math.random() - 0.5) * 3;
            } else {
                this._gx *= 0.55;
                this._gy *= 0.55;
            }
            const gx = this._gx;
            const gy = this._gy;
 
            // — Silhueta do clone materializando de cima para baixo —
            const revealH = this.h * Math.min(f2 * 1.35, 1);
            if (revealH > 0) {
                const topY = y - hh + gx * 0.3;
 
                ctx.save();
                // Clipping vertical: só mostra a parte "revelada"
                ctx.beginPath();
                ctx.rect(x - hw - 2, topY, this.w + 4, revealH);
                ctx.clip();
 
                // Silhueta roxa/verde translúcida (placeholder do clone)
                const silA  = Math.min(f2 * 1.6, 0.55);
                const silG  = ctx.createLinearGradient(x, topY, x, topY + this.h);
                silG.addColorStop(0,   `rgba(80, 200, 80, ${silA})`);
                silG.addColorStop(0.3, `rgba(140, 80, 220, ${silA * 0.85})`);
                silG.addColorStop(0.7, `rgba(100, 50, 180, ${silA * 0.7})`);
                silG.addColorStop(1,   `rgba(60, 30, 120, ${silA * 0.4})`);
                ctx.fillStyle   = silG;
                ctx.shadowColor = '#50c850';
                ctx.shadowBlur  = 18;
                ctx.fillRect(x - hw + gx, topY + gy, this.w, this.h);
                ctx.shadowBlur  = 0;
 
                // Borda de materialização na frente da revelação
                const edgeY = topY + revealH;
                const edgeA = Math.min(f2 * 2, 1) * (1 - Math.max(0, (f2 - 0.75) / 0.25));
                ctx.strokeStyle = `rgba(180, 255, 180, ${edgeA})`;
                ctx.lineWidth   = 2.5;
                ctx.shadowColor = '#80ff80';
                ctx.shadowBlur  = 14;
                ctx.beginPath();
                ctx.moveTo(x - hw + gx, edgeY);
                ctx.lineTo(x + hw + gx, edgeY);
                ctx.stroke();
                ctx.shadowBlur  = 0;
 
                ctx.restore();
            }
 
            // — Raios de magia dourada irradiando —
            for (const ray of this.magicRays) {
                if (f2 < ray.delay - 0.28) continue;
                const rP  = Math.min((f2 - (ray.delay - 0.28)) / 0.35, 1);
                const len = ray.len * rP;
                const rA  = Math.sin(rP * Math.PI) * 0.8;
 
                ctx.globalAlpha = rA;
                ctx.strokeStyle = rP < 0.5 ? '#daa520' : '#80ee80';
                ctx.lineWidth   = ray.width * (1 - rP * 0.4);
                ctx.shadowColor = '#daa520';
                ctx.shadowBlur  = 8;
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(
                    x + Math.cos(ray.angle) * len,
                    y + Math.sin(ray.angle) * len
                );
                ctx.stroke();
                ctx.shadowBlur = 0;
            }
 
            // — Fragmentos de espelho caindo/explodindo —
            for (const sh of this.shards) {
                if (f2 < sh.delay - 0.22) continue;
                const shP  = Math.min((f2 - (sh.delay - 0.22)) / sh.speed, 1);
                const dist = sh.dist * (0.4 + shP * 0.6);
                const fall = shP * shP * 18;
                const sx   = x + Math.cos(sh.angle) * dist;
                const sy   = y + Math.sin(sh.angle) * dist + fall;
                const shA  = Math.sin(shP * Math.PI) * 0.85;
 
                ctx.save();
                ctx.translate(sx, sy);
                ctx.rotate(sh.rot + shP * 1.2);
                ctx.globalAlpha = shA;
 
                // Fragmento de espelho (losango fino)
                const sw = sh.size;
                const sh2 = sh.size * sh.aspect;
                ctx.beginPath();
                ctx.moveTo(0,  -sw);
                ctx.lineTo(sh2, 0);
                ctx.lineTo(0,   sw);
                ctx.lineTo(-sh2, 0);
                ctx.closePath();
 
                // Reflexo interno
                const shGrad = ctx.createLinearGradient(-sh2, 0, sh2, 0);
                shGrad.addColorStop(0,   'rgba(255, 255, 255, 0.9)');
                shGrad.addColorStop(0.4, 'rgba(180, 220, 180, 0.7)');
                shGrad.addColorStop(1,   'rgba(100, 60, 200, 0.5)');
                ctx.fillStyle   = shGrad;
                ctx.shadowColor = '#aaffaa';
                ctx.shadowBlur  = 7;
                ctx.fill();
 
                ctx.strokeStyle = 'rgba(200, 255, 200, 0.6)';
                ctx.lineWidth   = 0.6;
                ctx.stroke();
                ctx.shadowBlur  = 0;
                ctx.restore();
            }
 
            // — Partículas de ilusão flutuando —
            ctx.font = '9px monospace';
            ctx.textAlign = 'center';
            for (const ip of this.illusionParticles) {
                if (f2 < ip.delay - 0.22) continue;
                const ipP  = Math.min((f2 - (ip.delay - 0.22)) / ip.life, 1);
                if (ipP >= 1) continue;
                const rise = ip.vy * ipP * 35;
                const px   = x + Math.cos(ip.angle) * ip.dist + gx * 0.3;
                const py   = y + Math.sin(ip.angle) * ip.dist * 0.5 + rise;
                const ipA  = Math.sin(ipP * Math.PI) * 0.75;
 
                ctx.globalAlpha = ipA;
                ctx.fillStyle   = ip.gold
                    ? `rgba(218, 165, 32, ${ipA})`
                    : `rgba(80, 230, 80, ${ipA})`;
                ctx.shadowColor = ip.gold ? '#daa520' : '#50ee50';
                ctx.shadowBlur  = 5;
                ctx.beginPath();
                ctx.arc(px, py, ip.size, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
            }
        }
 
        // ════════════════════════════════════════════════════
        // FASE 3  (p: 0.68 → 1.0) — PRESENÇA
        // ════════════════════════════════════════════════════
        if (p >= 0.68) {
            const f3 = (p - 0.68) / 0.32;
 
            // — Onda de choque de magia —
            for (let w = 0; w < 3; w++) {
                const wP  = Math.max(0, f3 - w * 0.14);
                const wR  = (hw + 10) * Math.min(wP * 2.2, 1);
                const wA  = (1 - Math.min(wP * 1.4, 1)) * (0.7 - w * 0.18);
                if (wA <= 0 || wR <= 0) continue;
 
                ctx.globalAlpha = wA;
                ctx.strokeStyle = w === 0 ? '#80ff80' : (w === 1 ? '#daa520' : '#cc88ff');
                ctx.lineWidth   = 2 - w * 0.4;
                ctx.shadowColor = w === 0 ? '#50ee50' : '#b8860b';
                ctx.shadowBlur  = 12;
                ctx.beginPath();
                ctx.arc(x, y, wR, 0, Math.PI * 2);
                ctx.stroke();
                ctx.shadowBlur = 0;
            }
 
            // — Aura de ilusão estabilizando —
            const auraA = (1 - f3) * 0.38;
            if (auraA > 0.01) {
                const aGrad = ctx.createRadialGradient(x, y, 0, x, y, hw + 8);
                aGrad.addColorStop(0,   `rgba(80, 200, 80,  ${auraA * 0.8})`);
                aGrad.addColorStop(0.5, `rgba(140, 60, 220, ${auraA * 0.5})`);
                aGrad.addColorStop(1,   'rgba(60, 20, 100, 0)');
                ctx.globalAlpha = 1;
                ctx.fillStyle   = aGrad;
                ctx.beginPath();
                ctx.arc(x, y, hw + 8, 0, Math.PI * 2);
                ctx.fill();
            }
 
            // — Texto "ILUSÃO" estilo nórdico —
            const txtP  = Math.min(f3 * 3.5, 1);
            const txtA  = txtP * (1 - Math.max(0, (f3 - 0.45) / 0.55));
            if (txtA > 0.02) {
                const rise = txtP * 7;
                ctx.globalAlpha = txtA;
                ctx.font        = 'bold 10px serif';
                ctx.textAlign   = 'center';
                ctx.fillStyle   = '#daa520';
                ctx.shadowColor = '#80ff80';
                ctx.shadowBlur  = 10;
                ctx.fillText('✦ ILUSÃO ✦', x, y - hh - 14 - rise);
                ctx.shadowBlur  = 0;
            }
 
            // — Brilho residual verde/dourado selando —
            const sealA = (1 - f3) * 0.28;
            if (sealA > 0.01) {
                const sGrad = ctx.createRadialGradient(x, y - hh, 0, x, y, hh * 1.3);
                sGrad.addColorStop(0, `rgba(218, 165, 32, ${sealA})`);
                sGrad.addColorStop(1, 'rgba(80, 200, 80, 0)');
                ctx.globalAlpha = 1;
                ctx.fillStyle   = sGrad;
                ctx.fillRect(x - hw - 4, y - hh - 4, this.w + 8, this.h + 8);
            }
        }
 
        ctx.restore();
    }
}

// ============================================================
// 🐆 PANTERA NEGRA — Efeitos Visuais (v2 — estilo Wakanda)
// ============================================================

// 🛡️ Explosão do Escudo de Vibranium — anéis tribais + circuito de energia
export class WakandaShieldExplosionEffect {
    constructor(x, y, radius, duration = 550) {
        this.x = x;
        this.y = y;
        this.maxRadius = radius;
        this.duration = duration;
        this.startTime = Date.now();
        this.isComplete = false;

        // Fragmentos de vibranium (losangos)
        this.shards = [];
        const shardCount = 18;
        for (let i = 0; i < shardCount; i++) {
            const angle = (Math.PI * 2 * i) / shardCount + Math.random() * 0.25;
            this.shards.push({
                angle, speed: 150 + Math.random() * 100,
                size: 4 + Math.random() * 4, spin: Math.random() * Math.PI * 2
            });
        }

        // Contas de kimoyo (pequenos orbes ciano orbitando)
        this.beads = [];
        for (let i = 0; i < 6; i++) {
            this.beads.push({ angle: (Math.PI * 2 / 6) * i, orbitSpeed: 3 + Math.random() * 2 });
        }

        // Padrão tribal (triângulos girando no anel médio)
        this.tribalCount = 8;
    }

    update(deltaTime) {
        if (Date.now() - this.startTime >= this.duration) this.isComplete = true;
    }

    draw(ctx) {
        const elapsed = Date.now() - this.startTime;
        const progress = Math.min(elapsed / this.duration, 1);
        if (progress >= 1) return;

        ctx.save();

        // Flash central
        const flashAlpha = Math.max(0, 1 - progress * 3);
        if (flashAlpha > 0) {
            ctx.globalAlpha = flashAlpha;
            const flashGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.maxRadius * 0.4);
            flashGrad.addColorStop(0, '#f5e8ff');
            flashGrad.addColorStop(0.4, '#c084fc');
            flashGrad.addColorStop(1, 'rgba(124,58,237,0)');
            ctx.fillStyle = flashGrad;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.maxRadius * 0.4, 0, Math.PI * 2);
            ctx.fill();
        }

        // 3 anéis de energia defasados
        [0, 0.15, 0.32].forEach((delayFrac, idx) => {
            const ringProgress = Math.max(0, Math.min(1, (progress - delayFrac) / (1 - delayFrac)));
            if (ringProgress <= 0 || ringProgress >= 1) return;
            const ringRadius = this.maxRadius * ringProgress;
            ctx.globalAlpha = (1 - ringProgress) * (idx === 0 ? 0.9 : 0.5);
            ctx.strokeStyle = idx === 1 ? '#22d3ee' : '#a855f7';
            ctx.lineWidth = idx === 0 ? 4 : 2;
            ctx.shadowColor = '#7c3aed';
            ctx.shadowBlur = 18;
            ctx.beginPath();
            ctx.arc(this.x, this.y, ringRadius, 0, Math.PI * 2);
            ctx.stroke();
        });

        // Padrão tribal — triângulos girando no anel médio
        const tribalRadius = this.maxRadius * 0.55 * progress;
        ctx.globalAlpha = Math.max(0, 1 - progress) * 0.6;
        for (let i = 0; i < this.tribalCount; i++) {
            const a = (Math.PI * 2 / this.tribalCount) * i + progress * 3;
            const tx = this.x + Math.cos(a) * tribalRadius;
            const ty = this.y + Math.sin(a) * tribalRadius;
            ctx.save();
            ctx.translate(tx, ty);
            ctx.rotate(a + Math.PI / 2);
            ctx.fillStyle = '#e9d5ff';
            ctx.beginPath();
            ctx.moveTo(0, -6);
            ctx.lineTo(4, 4);
            ctx.lineTo(-4, 4);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        // Contas de kimoyo orbitando (ciano)
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#22d3ee';
        this.beads.forEach(bead => {
            const a = bead.angle + progress * bead.orbitSpeed * 4;
            const r = this.maxRadius * 0.75 * progress;
            const bx = this.x + Math.cos(a) * r;
            const by = this.y + Math.sin(a) * r;
            ctx.globalAlpha = Math.max(0, 1 - progress) * 0.85;
            ctx.fillStyle = '#67e8f9';
            ctx.beginPath();
            ctx.arc(bx, by, 3, 0, Math.PI * 2);
            ctx.fill();
        });

        // Fragmentos de vibranium
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 10;
        this.shards.forEach(shard => {
            const dist = shard.speed * progress;
            const sx = this.x + Math.cos(shard.angle) * dist;
            const sy = this.y + Math.sin(shard.angle) * dist;
            const alpha = Math.max(0, 1 - progress * 1.3);
            if (alpha <= 0) return;
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(shard.spin + progress * 6);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#e9d5ff';
            ctx.beginPath();
            ctx.moveTo(0, -shard.size);
            ctx.lineTo(shard.size * 0.6, 0);
            ctx.lineTo(0, shard.size);
            ctx.lineTo(-shard.size * 0.6, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        });

        ctx.restore();
    }
}

// 😾 Ignição da Astúcia da Pantera
export class PantherRageIgniteEffect {
    constructor(x, y, duration = 550) {
        this.x = x; this.y = y;
        this.duration = duration;
        this.startTime = Date.now();
        this.isComplete = false;
        this.particles = [];
        for (let i = 0; i < 20; i++) {
            this.particles.push({
                angle: Math.random() * Math.PI * 2,
                speed: 60 + Math.random() * 80,
                size: 2.5 + Math.random() * 3.5
            });
        }
    }

    update(deltaTime) {
        if (Date.now() - this.startTime >= this.duration) this.isComplete = true;
    }

    draw(ctx) {
        const progress = Math.min((Date.now() - this.startTime) / this.duration, 1);
        if (progress >= 1) return;

        ctx.save();

        // Duplo anel de choque
        [0, 0.1].forEach(delay => {
            const p = Math.max(0, Math.min(1, (progress - delay) / (1 - delay)));
            if (p <= 0 || p >= 1) return;
            ctx.globalAlpha = (1 - p) * 0.75;
            ctx.strokeStyle = '#7c3aed';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 16;
            ctx.beginPath();
            ctx.arc(this.x, this.y, 55 * p, 0, Math.PI * 2);
            ctx.stroke();
        });

        // Rachaduras de energia saindo do centro (estilo circuito)
        ctx.globalAlpha = Math.max(0, 1 - progress * 1.4) * 0.8;
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
            const a = (Math.PI * 2 / 6) * i;
            const len = 30 * progress;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(this.x + Math.cos(a) * len, this.y + Math.sin(a) * len);
            ctx.lineTo(this.x + Math.cos(a + 0.3) * (len + 10), this.y + Math.sin(a + 0.3) * (len + 10));
            ctx.stroke();
        }

        // Fagulhas subindo
        this.particles.forEach(p => {
            const dist = p.speed * progress;
            const px = this.x + Math.cos(p.angle) * dist;
            const py = this.y + Math.sin(p.angle) * dist - progress * 24;
            ctx.globalAlpha = Math.max(0, 1 - progress) * 0.9;
            ctx.fillStyle = '#c084fc';
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 6;
            ctx.beginPath();
            ctx.arc(px, py, p.size, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.restore();
    }
}

// 🐾 Garras de Vibranium — v2 (carregamento → golpe triplo com rastro → impacto)
export class PantherClawSlashEffect {
    constructor(x, y, enraged = false, duration = 400) {
        this.x = x; this.y = y;
        this.enraged = enraged;
        this.duration = duration;
        this.startTime = Date.now();
        this.isComplete = false;
        this.baseAngle = Math.random() * Math.PI * 2;

        // Cores conforme estado
        this.primaryColor = enraged ? '#c084fc' : '#e2e8f0';
        this.secondaryColor = enraged ? '#a855f7' : '#94a3b8';
        this.accentColor = enraged ? '#f5e8ff' : '#ffffff';

        // Fagulhas ao longo dos cortes (pré-computadas p/ não tremer)
        this.sparks = [];
        const sparkCount = enraged ? 10 : 6;
        for (let i = 0; i < sparkCount; i++) {
            this.sparks.push({
                claw: Math.floor(Math.random() * 3) - 1,      // qual garra (-1, 0, 1)
                t: 0.2 + Math.random() * 0.6,                  // posição ao longo do corte
                perpOffset: (Math.random() - 0.5) * 6,
                delay: Math.random() * 0.35,
                size: 1.2 + Math.random() * 1.8,
                driftAngle: Math.random() * Math.PI * 2,
                driftSpeed: 20 + Math.random() * 30
            });
        }

        // Poeira de vibranium (debris pequenos) no impacto
        this.debris = [];
        for (let i = 0; i < (enraged ? 9 : 5); i++) {
            this.debris.push({
                angle: Math.random() * Math.PI * 2,
                speed: 30 + Math.random() * 50,
                size: 1 + Math.random() * 2
            });
        }

        // Tendrils de energia (só quando enfurecido)
        this.tendrils = [];
        if (enraged) {
            for (let i = 0; i < 5; i++) {
                this.tendrils.push({
                    angle: this.baseAngle + Math.PI / 2 + (Math.random() - 0.5) * 1.4,
                    len: 18 + Math.random() * 16,
                    jitter: (Math.random() - 0.5) * 0.6
                });
            }
        }
    }

    update(deltaTime) {
        if (Date.now() - this.startTime >= this.duration) this.isComplete = true;
    }

    draw(ctx) {
        const progress = Math.min((Date.now() - this.startTime) / this.duration, 1);
        if (progress >= 1) return;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.baseAngle);

        // ═══ FASE 1: CARREGAMENTO (0–15%) — garras se formando ═══
        if (progress < 0.15) {
            const chargeP = progress / 0.15;
            ctx.globalAlpha = chargeP * 0.8;
            ctx.strokeStyle = this.secondaryColor;
            ctx.shadowColor = this.secondaryColor;
            ctx.shadowBlur = 10;
            ctx.lineWidth = 1.5;
            for (let i = -1; i <= 1; i++) {
                const offset = i * 9;
                const len = 14 * chargeP;
                ctx.beginPath();
                ctx.moveTo(offset, -len / 2);
                ctx.lineTo(offset, len / 2);
                ctx.stroke();
            }
        }

        // ═══ FASE 2: GOLPE TRIPLO (10–65%) ═══
        const slashStart = 0.10, slashEnd = 0.65;
        if (progress >= slashStart) {
            const slashP = Math.min(1, Math.max(0, (progress - slashStart) / (slashEnd - slashStart)));
            const fade = Math.max(0, 1 - Math.max(0, (progress - slashEnd) / (1 - slashEnd)) * 2.2);

            // Após-imagens (2 cópias fantasmas atrasadas, dão sensação de velocidade)
            [0.18, 0.34].forEach((back, gi) => {
                const ghostP = Math.max(0, slashP - back);
                if (ghostP <= 0) return;
                ctx.globalAlpha = fade * 0.18 * (1 - gi * 0.4);
                ctx.strokeStyle = this.primaryColor;
                ctx.lineWidth = 2;
                const length = 30 + ghostP * 16;
                for (let i = -1; i <= 1; i++) {
                    const offset = i * 9;
                    ctx.beginPath();
                    ctx.moveTo(-length / 2 + offset, -length / 2);
                    ctx.quadraticCurveTo(offset, 0, -length / 2 + offset + length * ghostP, -length / 2 + length * ghostP);
                    ctx.stroke();
                }
            });

            // Os 3 cortes principais — com gradiente (base grossa → ponta fina) e brilho duplo
            const length = 30 + slashP * 16;
            for (let i = -1; i <= 1; i++) {
                const offset = i * 9;
                const startX = -length / 2 + offset, startY = -length / 2;
                const endX = length / 2 + offset, endY = length / 2;
                const curX = offset, curY = 0;

                const grad = ctx.createLinearGradient(startX, startY, endX, endY);
                grad.addColorStop(0, 'rgba(255,255,255,0)');
                grad.addColorStop(0.5, this.accentColor);
                grad.addColorStop(1, this.primaryColor);

                ctx.globalAlpha = fade * 0.95;
                ctx.strokeStyle = grad;
                ctx.shadowColor = this.secondaryColor;
                ctx.shadowBlur = this.enraged ? 16 : 9;
                ctx.lineCap = 'round';
                ctx.lineWidth = 3.4 - Math.abs(i) * 0.7;
                ctx.beginPath();
                ctx.moveTo(startX, startY);
                ctx.quadraticCurveTo(curX, curY, endX, endY);
                ctx.stroke();

                // Linha de brilho fina central (gravação de vibranium)
                ctx.globalAlpha = fade * 0.5;
                ctx.lineWidth = 0.8;
                ctx.strokeStyle = this.accentColor;
                ctx.beginPath();
                ctx.moveTo(startX, startY - 1.5);
                ctx.quadraticCurveTo(curX, curY - 1.5, endX, endY - 1.5);
                ctx.stroke();
            }

            // Fagulhas voando ao longo dos cortes
            ctx.shadowBlur = 6;
            this.sparks.forEach(spark => {
                const localP = slashP - spark.delay;
                if (localP < spark.t || localP > 1) return;
                const drift = (localP - spark.t) * spark.driftSpeed;
                const offset = spark.claw * 9;
                const baseX = -length / 2 + offset + length * spark.t;
                const baseY = -length / 2 + length * spark.t;
                const px = baseX + Math.cos(spark.driftAngle) * drift + spark.perpOffset;
                const py = baseY + Math.sin(spark.driftAngle) * drift;
                ctx.globalAlpha = fade * Math.max(0, 1 - (localP - spark.t) * 2) * 0.9;
                ctx.fillStyle = this.accentColor;
                ctx.beginPath();
                ctx.arc(px, py, spark.size, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        // ═══ FASE 3: IMPACTO (55–100%) ═══
        if (progress >= 0.55) {
            const impactP = (progress - 0.55) / 0.45;

            // Flash rápido no ponto de impacto
            const flash = Math.max(0, 1 - impactP * 4);
            if (flash > 0) {
                ctx.globalAlpha = flash * 0.8;
                const g = ctx.createRadialGradient(9, 9, 0, 9, 9, 20);
                g.addColorStop(0, this.accentColor);
                g.addColorStop(1, 'rgba(168,85,247,0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(9, 9, 20, 0, Math.PI * 2);
                ctx.fill();
            }

            // Onda de choque (só quando enfurecido — golpe mais brutal)
            if (this.enraged) {
                ctx.globalAlpha = Math.max(0, 1 - impactP) * 0.5;
                ctx.strokeStyle = '#a855f7';
                ctx.shadowColor = '#7c3aed';
                ctx.shadowBlur = 14;
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(9, 9, 26 * impactP, 0, Math.PI * 2);
                ctx.stroke();

                // Tendrils de energia rachando pra fora
                ctx.lineWidth = 1.3;
                ctx.globalAlpha = Math.max(0, 1 - impactP * 1.3) * 0.7;
                this.tendrils.forEach(t => {
                    ctx.beginPath();
                    ctx.moveTo(9, 9);
                    const midX = 9 + Math.cos(t.angle) * t.len * 0.5 * impactP;
                    const midY = 9 + Math.sin(t.angle) * t.len * 0.5 * impactP;
                    const endX = 9 + Math.cos(t.angle + t.jitter) * t.len * impactP;
                    const endY = 9 + Math.sin(t.angle + t.jitter) * t.len * impactP;
                    ctx.quadraticCurveTo(midX, midY, endX, endY);
                    ctx.stroke();
                });
            }

            // Poeira/estilhaços de vibranium no impacto
            const debrisFade = Math.max(0, 1 - impactP);
            if (debrisFade > 0) {
                ctx.shadowBlur = 5;
                this.debris.forEach(d => {
                    const dist = d.speed * impactP;
                    const dx = 9 + Math.cos(d.angle) * dist;
                    const dy = 9 + Math.sin(d.angle) * dist;
                    ctx.globalAlpha = debrisFade * 0.85;
                    ctx.fillStyle = this.accentColor;
                    ctx.beginPath();
                    ctx.arc(dx, dy, d.size, 0, Math.PI * 2);
                    ctx.fill();
                });
            }
        }

        ctx.restore();
    }
}

// 🗡️ Adaga de Vibranium arremessada (Juramento das Dora)
export class VibraniumDaggerThrowEffect {
    constructor(x1, y1, x2, y2, duration = 320) {
        this.x1 = x1; this.y1 = y1;
        this.x2 = x2; this.y2 = y2;
        this.duration = duration;
        this.startTime = Date.now();
        this.isComplete = false;
        this.angle = Math.atan2(y2 - y1, x2 - x1);
        this.dist = Math.hypot(x2 - x1, y2 - y1);
        this.arcHeight = Math.min(18, this.dist * 0.15);
        this.sparkles = [];
        for (let i = 0; i < 5; i++) this.sparkles.push({ t: i / 5, perp: (Math.random() - 0.5) * 5 });
    }

    update(deltaTime) {
        if (Date.now() - this.startTime >= this.duration) this.isComplete = true;
    }

    draw(ctx) {
        const progress = Math.min((Date.now() - this.startTime) / this.duration, 1);
        if (progress >= 1) return;

        const flightP = Math.min(1, progress / 0.7);
        const dx = this.x1 + (this.x2 - this.x1) * flightP;
        const arc = Math.sin(flightP * Math.PI) * this.arcHeight;
        const dy = this.y1 + (this.y2 - this.y1) * flightP - arc;

        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = '#a855f7';
        ctx.shadowColor = '#7c3aed';
        ctx.shadowBlur = 8;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        const steps = 8;
        for (let i = 0; i <= steps; i++) {
            const t = (i / steps) * flightP;
            const tx = this.x1 + (this.x2 - this.x1) * t;
            const ty = this.y1 + (this.y2 - this.y1) * t - Math.sin(t * Math.PI) * this.arcHeight;
            if (i === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
        }
        ctx.stroke();

        this.sparkles.forEach(s => {
            if (s.t > flightP) return;
            const tx = this.x1 + (this.x2 - this.x1) * s.t;
            const ty = this.y1 + (this.y2 - this.y1) * s.t - Math.sin(s.t * Math.PI) * this.arcHeight;
            const fade = Math.max(0, 1 - (flightP - s.t) * 4);
            ctx.globalAlpha = fade * 0.8;
            ctx.fillStyle = '#67e8f9';
            ctx.beginPath();
            ctx.arc(tx + s.perp, ty, 1.4, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.translate(dx, dy);
        ctx.rotate(this.angle + Math.PI / 2 + flightP * 10);
        ctx.globalAlpha = Math.max(0.2, 1 - progress * 0.5);
        ctx.fillStyle = '#e9d5ff';
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.moveTo(0, -9); ctx.lineTo(3, 4); ctx.lineTo(0, 8); ctx.lineTo(-3, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        if (progress >= 0.7) {
            const impactP = (progress - 0.7) / 0.3;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - impactP);
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 2;
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(this.x2, this.y2, 6 + impactP * 12, 0, Math.PI * 2);
            ctx.stroke();
            for (let i = 0; i < 4; i++) {
                const a = (Math.PI / 2) * i + impactP * 3;
                const d = 8 * impactP;
                ctx.globalAlpha = Math.max(0, 1 - impactP) * 0.7;
                ctx.fillStyle = '#e9d5ff';
                ctx.beginPath();
                ctx.arc(this.x2 + Math.cos(a) * d, this.y2 + Math.sin(a) * d, 1.3, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }
}

// 🌊 Onda final do Juramento das Dora — detonação em massa
// 💥 Execução Tripla — adagas conectando e rompendo o inimigo
// 💥 Execução Tripla — adagas conectando e rompendo o inimigo
export class DaggerExecutionBurstEffect {
    constructor(x, y, duration = 650) {
        this.x = x; this.y = y;
        this.duration = duration;
        this.startTime = Date.now();
        this.isComplete = false;

        this.ghostDaggers = [0, 1, 2].map(i => ({
            angle: (Math.PI * 2 / 3) * i + Math.random() * 0.3,
            startDist: 50 + Math.random() * 15
        }));

        this.cracks = [];
        for (let i = 0; i < 8; i++) {
            const baseAngle = (Math.PI * 2 / 8) * i + Math.random() * 0.2;
            const segs = [];
            let a = baseAngle, len = 0;
            const totalLen = 22 + Math.random() * 18;
            for (let s = 0; s < 2; s++) {
                a += (Math.random() - 0.5) * 0.6;
                len += totalLen / 2;
                segs.push({ angle: a, len });
            }
            this.cracks.push(segs);
        }
    }

    update(deltaTime) {
        if (Date.now() - this.startTime >= this.duration) this.isComplete = true;
    }

    draw(ctx) {
        const progress = Math.min((Date.now() - this.startTime) / this.duration, 1);
        if (progress >= 1) return;

        ctx.save();

        const convergeEnd = 0.35;
        if (progress < convergeEnd + 0.05) {
            const p = Math.min(1, progress / convergeEnd);
            this.ghostDaggers.forEach(gd => {
                const dist = gd.startDist * (1 - p);
                const gx = this.x + Math.cos(gd.angle) * dist;
                const gy = this.y + Math.sin(gd.angle) * dist;
                ctx.save();
                ctx.translate(gx, gy);
                ctx.rotate(gd.angle + Math.PI / 2 + p * 4);
                ctx.globalAlpha = 0.3 + p * 0.6;
                ctx.fillStyle = '#e9d5ff';
                ctx.shadowColor = '#c084fc';
                ctx.shadowBlur = 8;
                ctx.beginPath();
                ctx.moveTo(0, -8); ctx.lineTo(2.5, 3); ctx.lineTo(0, 6); ctx.lineTo(-2.5, 3);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            });
        }

        if (progress >= 0.3) {
            const burstP = (progress - 0.3) / 0.7;

            const flash = Math.max(0, 1 - burstP * 4);
            if (flash > 0) {
                ctx.globalAlpha = flash;
                const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 45);
                g.addColorStop(0, '#ffffff');
                g.addColorStop(0.4, '#e9d5ff');
                g.addColorStop(1, 'rgba(124,58,237,0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(this.x, this.y, 45, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.globalAlpha = Math.max(0, 1 - burstP) * 0.85;
            ctx.strokeStyle = '#c084fc';
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 10;
            ctx.lineWidth = 1.6;
            const crackGrow = Math.min(1, burstP * 3);
            this.cracks.forEach(segs => {
                ctx.beginPath();
                ctx.moveTo(this.x, this.y);
                segs.forEach(seg => {
                    const l = seg.len * crackGrow;
                    ctx.lineTo(this.x + Math.cos(seg.angle) * l, this.y + Math.sin(seg.angle) * l);
                });
                ctx.stroke();
            });

            [0, 0.12].forEach((delay, idx) => {
                const p = Math.max(0, Math.min(1, (burstP - delay) / (1 - delay)));
                if (p <= 0 || p >= 1) return;
                ctx.globalAlpha = (1 - p) * (idx === 0 ? 0.75 : 0.4);
                ctx.strokeStyle = idx === 0 ? '#7c3aed' : '#22d3ee';
                ctx.lineWidth = idx === 0 ? 3 : 1.5;
                ctx.beginPath();
                ctx.arc(this.x, this.y, 50 * p, 0, Math.PI * 2);
                ctx.stroke();
            });
        }

        ctx.restore();
    }
}

// 🌊 Onda final do Juramento das Dora — detonação em massa
export class DaggerDetonationWaveEffect {
    constructor(x, y, radius, duration = 900) {
        this.x = x; this.y = y;
        this.maxRadius = radius;
        this.duration = duration;
        this.startTime = Date.now();
        this.isComplete = false;

        this.embers = [];
        for (let i = 0; i < 28; i++) {
            this.embers.push({
                angle: Math.random() * Math.PI * 2,
                speed: 90 + Math.random() * 140,
                size: 2.5 + Math.random() * 4,
                flame: Math.random() > 0.5
            });
        }

        this.chaosLines = [];
        for (let i = 0; i < 12; i++) {
            const baseAngle = (Math.PI * 2 / 12) * i + Math.random() * 0.25;
            const segs = [];
            let a = baseAngle, len = 0;
            const totalLen = radius * (0.6 + Math.random() * 0.5);
            for (let s = 0; s < 3; s++) {
                a += (Math.random() - 0.5) * 0.5;
                len += totalLen / 3;
                segs.push({ angle: a, len });
            }
            this.chaosLines.push(segs);
        }
    }

    update(deltaTime) {
        if (Date.now() - this.startTime >= this.duration) this.isComplete = true;
    }

    draw(ctx) {
        const progress = Math.min((Date.now() - this.startTime) / this.duration, 1);
        if (progress >= 1) return;

        ctx.save();

        const scorchFade = Math.max(0, 1 - progress * 0.8);
        if (scorchFade > 0) {
            ctx.globalAlpha = scorchFade * 0.3;
            const sg = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.maxRadius * 0.5);
            sg.addColorStop(0, '#1e1033');
            sg.addColorStop(1, 'rgba(30,16,51,0)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.maxRadius * 0.5, 0, Math.PI * 2);
            ctx.fill();
        }

        [0, 0.12, 0.28].forEach((delay, idx) => {
            const p = Math.max(0, Math.min(1, (progress - delay) / (1 - delay)));
            if (p <= 0 || p >= 1) return;
            const r = this.maxRadius * p;
            ctx.globalAlpha = (1 - p) * (idx === 0 ? 0.85 : 0.45);
            ctx.strokeStyle = idx === 1 ? '#22d3ee' : '#a855f7';
            ctx.lineWidth = 6 - idx * 1.5;
            ctx.shadowColor = '#7c3aed';
            ctx.shadowBlur = 22;
            ctx.beginPath();
            ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
            ctx.stroke();
        });

        const chaosGrow = Math.min(1, progress * 2);
        const chaosFade = Math.max(0, 1 - progress * 1.3);
        if (chaosFade > 0) {
            ctx.globalAlpha = chaosFade * 0.5;
            ctx.strokeStyle = '#e9d5ff';
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 8;
            ctx.lineWidth = 1.2;
            this.chaosLines.forEach(segs => {
                ctx.beginPath();
                ctx.moveTo(this.x, this.y);
                let cx = this.x, cy = this.y;
                segs.forEach(seg => {
                    const l = seg.len * chaosGrow;
                    cx = this.x + Math.cos(seg.angle) * l;
                    cy = this.y + Math.sin(seg.angle) * l;
                    ctx.lineTo(cx, cy);
                });
                ctx.stroke();
            });
        }

        this.embers.forEach(e => {
            const dist = e.speed * progress;
            const ex = this.x + Math.cos(e.angle) * dist;
            const ey = this.y + Math.sin(e.angle) * dist - progress * 34;
            const alpha = Math.max(0, 1 - progress);
            if (alpha <= 0) return;
            ctx.globalAlpha = alpha * 0.85;
            if (e.flame) {
                const fg = ctx.createRadialGradient(ex, ey, 0, ex, ey, e.size * 1.8);
                fg.addColorStop(0, '#f5d0fe');
                fg.addColorStop(0.6, '#a855f7');
                fg.addColorStop(1, 'rgba(124,58,237,0)');
                ctx.fillStyle = fg;
                ctx.beginPath();
                ctx.arc(ex, ey, e.size * 1.8, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = '#c084fc';
                ctx.shadowColor = '#a855f7';
                ctx.shadowBlur = 8;
                ctx.beginPath();
                ctx.arc(ex, ey, e.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });

        ctx.restore();
    }
}

// 🐾 Pegada de pantera deixada durante a perseguição
export class PantherPawPrintEffect {
    constructor(x, y, angle, duration = 900) {
        this.x = x; this.y = y;
        this.angle = angle;
        this.duration = duration;
        this.startTime = Date.now();
        this.isComplete = false;
    }

    update(deltaTime) {
        if (Date.now() - this.startTime >= this.duration) this.isComplete = true;
    }

    draw(ctx) {
        const progress = Math.min((Date.now() - this.startTime) / this.duration, 1);
        if (progress >= 1) return;

        const fadeIn = Math.min(1, progress * 6);
        const fadeOut = Math.max(0, 1 - Math.max(0, (progress - 0.3) / 0.7));
        const alpha = Math.min(fadeIn, fadeOut);
        if (alpha <= 0) return;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle + Math.PI / 2);
        ctx.globalAlpha = alpha * 0.55;
        ctx.fillStyle = '#6b21a8';
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 4;

        ctx.beginPath();
        ctx.ellipse(0, 3, 3.2, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        [-4.5, -1.6, 1.6, 4.5].forEach(ox => {
            ctx.beginPath();
            ctx.ellipse(ox, -3.5 + Math.abs(ox) * 0.3, 1.4, 1.9, 0, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.restore();
    }
}

// 🗡️ Arremesso de Lança de Vibranium — v2 (carregamento → voo giratório → impacto épico)
export class VibraniumSpearThrowEffect {
    constructor(x1, y1, x2, y2, duration = 900) {
        this.x1 = x1; this.y1 = y1;
        this.x2 = x2; this.y2 = y2;
        this.duration = duration;
        this.startTime = Date.now();
        this.isComplete = false;
        this.angle = Math.atan2(y2 - y1, x2 - x1);
        this.dist = Math.hypot(x2 - x1, y2 - y1);

        // ── Pré-computado (pra não "tremer" desenhando aleatório todo frame) ──

        // Contas de kimoyo que se soltam da lança durante o voo
        this.trailBeads = [];
        for (let i = 0; i < 10; i++) {
            this.trailBeads.push({
                t: i / 10,                       // posição ao longo do trajeto (0-1)
                perpOffset: (Math.random() - 0.5) * 14,
                size: 1.5 + Math.random() * 2
            });
        }

        // Fissuras no chão no impacto (linhas irregulares, estilo circuito/rachadura)
        this.cracks = [];
        const crackCount = 9;
        for (let i = 0; i < crackCount; i++) {
            const baseAngle = (Math.PI * 2 / crackCount) * i + (Math.random() - 0.5) * 0.3;
            const segments = [];
            let a = baseAngle;
            let len = 0;
            const totalLen = 46 + Math.random() * 30;
            for (let s = 0; s < 3; s++) {
                a += (Math.random() - 0.5) * 0.5;
                len += totalLen / 3;
                segments.push({ angle: a, len });
            }
            this.cracks.push(segments);
        }

        // Estilhaços de vibranium (losangos) voando no impacto
        this.shards = [];
        const shardCount = 16;
        for (let i = 0; i < shardCount; i++) {
            const a = (Math.PI * 2 * i) / shardCount + Math.random() * 0.25;
            this.shards.push({
                angle: a, speed: 90 + Math.random() * 130,
                size: 3 + Math.random() * 4, spin: Math.random() * Math.PI * 2
            });
        }

        // Brasas roxas subindo com leve arco
        this.embers = [];
        for (let i = 0; i < 14; i++) {
            this.embers.push({
                angle: Math.random() * Math.PI * 2,
                speed: 40 + Math.random() * 60,
                size: 2 + Math.random() * 2.5,
                riseSpeed: 30 + Math.random() * 40
            });
        }

        // Raios de luz do clarão central
        this.rayCount = 10;
        this.rayJitter = Array.from({ length: this.rayCount }, () => Math.random() * 0.15);
    }

    update(deltaTime) {
        if (Date.now() - this.startTime >= this.duration) this.isComplete = true;
    }

    draw(ctx) {
        const progress = Math.min((Date.now() - this.startTime) / this.duration, 1);
        if (progress >= 1) return;

        // ── FASES ──
        // 0.00–0.10 → carregamento (flare roxo crescendo na mão do Pantera)
        // 0.10–0.55 → voo giratório com rastro duplo-hélice
        // 0.55–1.00 → impacto em camadas

        ctx.save();

        // ═══ FASE 1: CARREGAMENTO ═══
        if (progress < 0.12) {
            const chargeP = progress / 0.12;
            ctx.globalAlpha = chargeP * 0.9;
            const grad = ctx.createRadialGradient(this.x1, this.y1, 0, this.x1, this.y1, 16 * chargeP);
            grad.addColorStop(0, '#f5e8ff');
            grad.addColorStop(0.5, '#a855f7');
            grad.addColorStop(1, 'rgba(124,58,237,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(this.x1, this.y1, 16 * chargeP, 0, Math.PI * 2);
            ctx.fill();

            // Fagulhas sendo puxadas pra dentro (charge-up)
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 1;
            ctx.globalAlpha = chargeP * 0.6;
            for (let i = 0; i < 5; i++) {
                const a = (Math.PI * 2 / 5) * i + progress * 10;
                const r = 24 * (1 - chargeP);
                ctx.beginPath();
                ctx.moveTo(this.x1 + Math.cos(a) * (r + 14), this.y1 + Math.sin(a) * (r + 14));
                ctx.lineTo(this.x1 + Math.cos(a) * r, this.y1 + Math.sin(a) * r);
                ctx.stroke();
            }
        }

        // ═══ FASE 2: VOO ═══
        const flightStart = 0.10, flightEnd = 0.55;
        if (progress >= flightStart && progress < flightEnd + 0.05) {
            const flightP = Math.min(1, Math.max(0, (progress - flightStart) / (flightEnd - flightStart)));
            const sx = this.x1 + (this.x2 - this.x1) * flightP;
            const sy = this.y1 + (this.y2 - this.y1) * flightP;

            // Rastro duplo-hélice (2 fitas de energia entrelaçadas)
            ctx.lineWidth = 2;
            ctx.shadowColor = '#7c3aed';
            ctx.shadowBlur = 10;
            [1, -1].forEach(side => {
                ctx.strokeStyle = side === 1 ? '#a855f7' : '#22d3ee';
                ctx.globalAlpha = 0.55;
                ctx.beginPath();
                const steps = 14;
                for (let i = 0; i <= steps; i++) {
                    const t = (i / steps) * flightP;
                    if (t > flightP) break;
                    const px = this.x1 + (this.x2 - this.x1) * t;
                    const py = this.y1 + (this.y2 - this.y1) * t;
                    const wave = Math.sin(t * 22 + progress * 30) * 6 * side;
                    const perpAngle = this.angle + Math.PI / 2;
                    const wx = px + Math.cos(perpAngle) * wave;
                    const wy = py + Math.sin(perpAngle) * wave;
                    if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
                }
                ctx.stroke();
            });

            // Contas de kimoyo soltando do rastro
            ctx.shadowBlur = 6;
            this.trailBeads.forEach(bead => {
                if (bead.t > flightP) return;
                const bx = this.x1 + (this.x2 - this.x1) * bead.t;
                const by = this.y1 + (this.y2 - this.y1) * bead.t;
                const perpAngle = this.angle + Math.PI / 2;
                const fade = Math.max(0, 1 - (flightP - bead.t) * 3);
                ctx.globalAlpha = fade * 0.8;
                ctx.fillStyle = '#67e8f9';
                ctx.beginPath();
                ctx.arc(bx + Math.cos(perpAngle) * bead.perpOffset, by + Math.sin(perpAngle) * bead.perpOffset, bead.size, 0, Math.PI * 2);
                ctx.fill();
            });

            // Após-imagens (ghost trail) da lança
            [0.12, 0.24].forEach(back => {
                const ghostP = Math.max(0, flightP - back);
                const gx = this.x1 + (this.x2 - this.x1) * ghostP;
                const gy = this.y1 + (this.y2 - this.y1) * ghostP;
                ctx.save();
                ctx.translate(gx, gy);
                ctx.rotate(this.angle + Math.PI / 2 + flightP * 14);
                ctx.globalAlpha = 0.15;
                ctx.fillStyle = '#c084fc';
                ctx.beginPath();
                ctx.moveTo(0, -16); ctx.lineTo(3, -4); ctx.lineTo(0, 10); ctx.lineTo(-3, -4);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            });

            // Corpo da lança girando rapidamente (efeito "javelin spin")
            ctx.save();
            ctx.translate(sx, sy);
            ctx.rotate(this.angle + Math.PI / 2 + flightP * 18);
            ctx.globalAlpha = 1;
            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 12;
            const grad2 = ctx.createLinearGradient(0, -22, 0, 14);
            grad2.addColorStop(0, '#f5e8ff');
            grad2.addColorStop(0.4, '#e9d5ff');
            grad2.addColorStop(1, '#a855f7');
            ctx.fillStyle = grad2;
            ctx.beginPath();
            ctx.moveTo(0, -22);
            ctx.lineTo(4.5, -5);
            ctx.lineTo(2, 14);
            ctx.lineTo(-2, 14);
            ctx.lineTo(-4.5, -5);
            ctx.closePath();
            ctx.fill();
            // Linha de brilho central (gravação vibranium)
            ctx.strokeStyle = '#67e8f9';
            ctx.lineWidth = 0.8;
            ctx.globalAlpha = 0.7;
            ctx.beginPath();
            ctx.moveTo(0, -18); ctx.lineTo(0, 10);
            ctx.stroke();
            ctx.restore();
        }

        // ═══ FASE 3: IMPACTO ═══
        if (progress >= 0.55) {
            const impactP = (progress - 0.55) / 0.45;

            // Clarão inicial (rápido)
            const flash = Math.max(0, 1 - impactP * 5);
            if (flash > 0) {
                ctx.globalAlpha = flash;
                const fg = ctx.createRadialGradient(this.x2, this.y2, 0, this.x2, this.y2, 85);
                fg.addColorStop(0, '#ffffff');
                fg.addColorStop(0.35, '#e9d5ff');
                fg.addColorStop(1, 'rgba(124,58,237,0)');
                ctx.fillStyle = fg;
                ctx.beginPath();
                ctx.arc(this.x2, this.y2, 85, 0, Math.PI * 2);
                ctx.fill();
            }

            // Raios de luz radiais (rápidos, somem cedo)
            const rayFade = Math.max(0, 1 - impactP * 3);
            if (rayFade > 0) {
                ctx.globalAlpha = rayFade * 0.7;
                ctx.strokeStyle = '#f5e8ff';
                ctx.lineWidth = 2;
                for (let i = 0; i < this.rayCount; i++) {
                    const a = (Math.PI * 2 / this.rayCount) * i + this.rayJitter[i];
                    const len = 60 * Math.min(1, impactP * 4);
                    ctx.beginPath();
                    ctx.moveTo(this.x2, this.y2);
                    ctx.lineTo(this.x2 + Math.cos(a) * len, this.y2 + Math.sin(a) * len);
                    ctx.stroke();
                }
            }

            // Círculo tribal wakandano gravado no chão (gira e desbota devagar)
            const runeFade = Math.max(0, 1 - impactP);
            if (runeFade > 0) {
                ctx.save();
                ctx.translate(this.x2, this.y2);
                ctx.rotate(impactP * 2.2);
                ctx.globalAlpha = runeFade * 0.6;
                ctx.strokeStyle = '#a855f7';
                ctx.shadowColor = '#7c3aed';
                ctx.shadowBlur = 10;
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(0, 0, 34 * Math.min(1, impactP * 3), 0, Math.PI * 2);
                ctx.stroke();
                for (let i = 0; i < 6; i++) {
                    const a = (Math.PI * 2 / 6) * i;
                    const r = 34 * Math.min(1, impactP * 3);
                    ctx.save();
                    ctx.rotate(a);
                    ctx.translate(0, -r);
                    ctx.beginPath();
                    ctx.moveTo(0, -5);
                    ctx.lineTo(3.5, 3);
                    ctx.lineTo(-3.5, 3);
                    ctx.closePath();
                    ctx.stroke();
                    ctx.restore();
                }
                ctx.restore();
            }

            // 2 ondas de choque expandindo (defasadas, roxa + ciano)
            [0, 0.15].forEach((delay, idx) => {
                const p = Math.max(0, Math.min(1, (impactP - delay) / (1 - delay)));
                if (p <= 0 || p >= 1) return;
                const r = 95 * p;
                ctx.globalAlpha = (1 - p) * (idx === 0 ? 0.85 : 0.4);
                ctx.strokeStyle = idx === 0 ? '#7c3aed' : '#22d3ee';
                ctx.lineWidth = idx === 0 ? 4 : 2;
                ctx.shadowColor = '#a855f7';
                ctx.shadowBlur = 16;
                ctx.beginPath();
                ctx.arc(this.x2, this.y2, r, 0, Math.PI * 2);
                ctx.stroke();
            });

            // Fissuras no chão (rachaduras irregulares, crescem e desbotam devagar)
            const crackGrow = Math.min(1, impactP * 2.5);
            const crackFade = Math.max(0, 1 - impactP * 1.1);
            if (crackFade > 0) {
                ctx.globalAlpha = crackFade * 0.75;
                ctx.strokeStyle = '#c084fc';
                ctx.shadowColor = '#a855f7';
                ctx.shadowBlur = 6;
                ctx.lineWidth = 1.4;
                this.cracks.forEach(segments => {
                    ctx.beginPath();
                    ctx.moveTo(this.x2, this.y2);
                    let cx = this.x2, cy = this.y2;
                    segments.forEach(seg => {
                        const segLen = seg.len * crackGrow;
                        cx = this.x2 + Math.cos(seg.angle) * segLen;
                        cy = this.y2 + Math.sin(seg.angle) * segLen;
                        ctx.lineTo(cx, cy);
                    });
                    ctx.stroke();
                });
            }

            // Estilhaços de vibranium voando
            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 8;
            this.shards.forEach(shard => {
                const d = shard.speed * impactP;
                const fx = this.x2 + Math.cos(shard.angle) * d;
                const fy = this.y2 + Math.sin(shard.angle) * d;
                const a = Math.max(0, 1 - impactP * 1.2);
                if (a <= 0) return;
                ctx.save();
                ctx.translate(fx, fy);
                ctx.rotate(shard.spin + impactP * 6);
                ctx.globalAlpha = a;
                ctx.fillStyle = '#e9d5ff';
                ctx.beginPath();
                ctx.moveTo(0, -shard.size); ctx.lineTo(shard.size * 0.6, 0);
                ctx.lineTo(0, shard.size); ctx.lineTo(-shard.size * 0.6, 0);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            });

            // Brasas roxas subindo com leve arco
            this.embers.forEach(e => {
                const d = e.speed * impactP;
                const ex = this.x2 + Math.cos(e.angle) * d;
                const ey = this.y2 + Math.sin(e.angle) * d - e.riseSpeed * impactP * impactP;
                const a = Math.max(0, 1 - impactP);
                if (a <= 0) return;
                ctx.globalAlpha = a * 0.8;
                ctx.fillStyle = Math.random() > 0.5 ? '#c084fc' : '#f5d0fe';
                ctx.shadowColor = '#a855f7';
                ctx.shadowBlur = 6;
                ctx.beginPath();
                ctx.arc(ex, ey, e.size, 0, Math.PI * 2);
                ctx.fill();
            });

            // Brilho residual da cratera (fica pulsando até o fim)
            const emberGlowFade = Math.max(0, 1 - Math.max(0, (impactP - 0.5) / 0.5));
            if (emberGlowFade > 0) {
                const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 90);
                ctx.globalAlpha = emberGlowFade * 0.35 * pulse;
                const gg = ctx.createRadialGradient(this.x2, this.y2, 0, this.x2, this.y2, 20);
                gg.addColorStop(0, '#e9d5ff');
                gg.addColorStop(1, 'rgba(124,58,237,0)');
                ctx.fillStyle = gg;
                ctx.beginPath();
                ctx.arc(this.x2, this.y2, 20, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        ctx.restore();
    }
}

// 🐆 Ativação do Juramento das Dora — manto descendo sobre o território
export class DoraOathActivationEffect {
    constructor(x, y, radius, duration = 900) {
        this.x = x; this.y = y;
        this.radius = radius;
        this.duration = duration;
        this.startTime = Date.now();
        this.isComplete = false;

        this.runeCount = 8;
        this.runeSeeds = Array.from({ length: this.runeCount }, () => Math.random() * Math.PI * 2);

        this.mistParticles = [];
        for (let i = 0; i < 20; i++) {
            const a = Math.random() * Math.PI * 2;
            this.mistParticles.push({
                startAngle: a,
                startDist: radius * (0.7 + Math.random() * 0.5),
                size: 6 + Math.random() * 10,
                wobble: Math.random() * Math.PI * 2
            });
        }

        this.shards = [];
        for (let i = 0; i < 14; i++) {
            const a = (Math.PI * 2 * i) / 14 + Math.random() * 0.2;
            this.shards.push({ angle: a, speed: 100 + Math.random() * 90, size: 3 + Math.random() * 3, spin: Math.random() * Math.PI * 2 });
        }
    }

    update(deltaTime) {
        if (Date.now() - this.startTime >= this.duration) this.isComplete = true;
    }

    draw(ctx) {
        const progress = Math.min((Date.now() - this.startTime) / this.duration, 1);
        if (progress >= 1) return;

        ctx.save();

        // ═══ FASE 1 (0–35%): névoa e runas convergindo ═══
        const gatherEnd = 0.35;
        if (progress < gatherEnd + 0.05) {
            const gatherP = Math.min(1, progress / gatherEnd);

            ctx.globalAlpha = 0.5 * gatherP;
            this.mistParticles.forEach(p => {
                const dist = p.startDist * (1 - gatherP * 0.75);
                const wob = Math.sin(progress * 8 + p.wobble) * 6;
                const mx = this.x + Math.cos(p.startAngle) * dist + wob;
                const my = this.y + Math.sin(p.startAngle) * dist + wob * 0.5;
                const g = ctx.createRadialGradient(mx, my, 0, mx, my, p.size);
                g.addColorStop(0, 'rgba(124,58,237,0.5)');
                g.addColorStop(1, 'rgba(124,58,237,0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(mx, my, p.size, 0, Math.PI * 2);
                ctx.fill();
            });

            ctx.globalAlpha = gatherP * 0.8;
            ctx.strokeStyle = '#a855f7';
            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 10;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2 * gatherP);
            ctx.stroke();

            this.runeSeeds.forEach((seed, i) => {
                const litP = Math.max(0, Math.min(1, (gatherP * this.runeCount) - i));
                if (litP <= 0) return;
                const rx = this.x + Math.cos(seed) * this.radius;
                const ry = this.y + Math.sin(seed) * this.radius;
                ctx.save();
                ctx.translate(rx, ry);
                ctx.rotate(seed + Math.PI / 2);
                ctx.globalAlpha = litP * 0.9;
                ctx.fillStyle = '#e9d5ff';
                ctx.beginPath();
                ctx.moveTo(0, -5); ctx.lineTo(3.5, 3); ctx.lineTo(-3.5, 3);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            });
        }

        // ═══ FASE 2 (28–48%): blecaute — o manto "trava" ═══
        if (progress >= 0.28 && progress < 0.48) {
            const snapP = (progress - 0.28) / 0.2;
            const snapAlpha = Math.sin(snapP * Math.PI);
            ctx.globalAlpha = snapAlpha * 0.7;
            ctx.fillStyle = '#1e1033';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius * 0.6, 0, Math.PI * 2);
            ctx.fill();
        }

        // ═══ FASE 3 (40–100%): explosão de energia se dissipando ═══
        if (progress >= 0.4) {
            const burstP = (progress - 0.4) / 0.6;

            const flash = Math.max(0, 1 - burstP * 4);
            if (flash > 0) {
                ctx.globalAlpha = flash;
                const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 50);
                g.addColorStop(0, '#f5e8ff');
                g.addColorStop(0.5, '#c084fc');
                g.addColorStop(1, 'rgba(124,58,237,0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.arc(this.x, this.y, 50, 0, Math.PI * 2);
                ctx.fill();
            }

            [0, 0.15].forEach((delay, idx) => {
                const p = Math.max(0, Math.min(1, (burstP - delay) / (1 - delay)));
                if (p <= 0 || p >= 1) return;
                const r = this.radius * 1.1 * p;
                ctx.globalAlpha = (1 - p) * (idx === 0 ? 0.8 : 0.4);
                ctx.strokeStyle = idx === 0 ? '#7c3aed' : '#22d3ee';
                ctx.lineWidth = idx === 0 ? 3 : 1.6;
                ctx.shadowColor = '#a855f7';
                ctx.shadowBlur = 14;
                ctx.beginPath();
                ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
                ctx.stroke();
            });

            ctx.shadowBlur = 8;
            this.shards.forEach(s => {
                const d = s.speed * burstP;
                const alpha = Math.max(0, 1 - burstP * 1.2);
                if (alpha <= 0) return;
                const sx = this.x + Math.cos(s.angle) * d;
                const sy = this.y + Math.sin(s.angle) * d;
                ctx.save();
                ctx.translate(sx, sy);
                ctx.rotate(s.spin + burstP * 6);
                ctx.globalAlpha = alpha;
                ctx.fillStyle = '#e9d5ff';
                ctx.beginPath();
                ctx.moveTo(0, -s.size); ctx.lineTo(s.size * 0.6, 0);
                ctx.lineTo(0, s.size); ctx.lineTo(-s.size * 0.6, 0);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            });
        }

        ctx.restore();
    }
}

// 🐆 Manifestação de Bast — preparação (silhueta espectral roxa se formando)
export class BastManifestEffect {
    constructor(x, y, duration = 500) {
        this.x = x; this.y = y;
        this.duration = duration;
        this.startTime = Date.now();
        this.isComplete = false;
        this.wisps = [];
        for (let i = 0; i < 10; i++) {
            this.wisps.push({
                angle: Math.random() * Math.PI * 2,
                dist: 30 + Math.random() * 20,
                speed: 0.5 + Math.random() * 0.5
            });
        }
    }

    update(deltaTime) {
        if (Date.now() - this.startTime >= this.duration) this.isComplete = true;
    }

    draw(ctx) {
        const progress = Math.min((Date.now() - this.startTime) / this.duration, 1);
        if (progress >= 1) return;

        ctx.save();

        // Silhueta espectral de pantera crescendo atrás do Pantera
        ctx.globalAlpha = progress * 0.5;
        const grad = ctx.createRadialGradient(this.x, this.y - 10, 0, this.x, this.y - 10, 34 * progress);
        grad.addColorStop(0, 'rgba(233,213,255,0.6)');
        grad.addColorStop(0.6, 'rgba(168,85,247,0.4)');
        grad.addColorStop(1, 'rgba(124,58,237,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(this.x, this.y - 10, 26 * progress, 20 * progress, 0, 0, Math.PI * 2);
        ctx.fill();

        // Silhueta felina simplificada (cabeça + orelhas)
        ctx.globalAlpha = progress * 0.6;
        ctx.fillStyle = '#7c3aed';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y - 14, 12 * progress, 9 * progress, 0, 0, Math.PI * 2);
        ctx.fill();
        [-1, 1].forEach(side => {
            ctx.beginPath();
            ctx.moveTo(this.x + side * 8 * progress, this.y - 20 * progress - 4);
            ctx.lineTo(this.x + side * 13 * progress, this.y - 28 * progress - 4);
            ctx.lineTo(this.x + side * 4 * progress, this.y - 22 * progress - 4);
            ctx.closePath();
            ctx.fill();
        });

        // Olhos brilhantes
        ctx.globalAlpha = progress;
        ctx.fillStyle = '#f5e8ff';
        ctx.shadowColor = '#e9d5ff';
        ctx.shadowBlur = 8;
        [-4, 4].forEach(ox => {
            ctx.beginPath();
            ctx.arc(this.x + ox * progress, this.y - 15, 1.5, 0, Math.PI * 2);
            ctx.fill();
        });

        // Névoa/faíscas orbitando (energia se acumulando)
        ctx.shadowBlur = 6;
        this.wisps.forEach(w => {
            const a = w.angle + progress * w.speed * 10;
            const r = w.dist * (1 - progress * 0.5);
            const wx = this.x + Math.cos(a) * r;
            const wy = this.y - 10 + Math.sin(a) * r * 0.6;
            ctx.globalAlpha = progress * 0.6;
            ctx.fillStyle = '#c084fc';
            ctx.beginPath();
            ctx.arc(wx, wy, 2, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.restore();
    }
}

// 🐆 Descida de Bast — arremesso + impacto em grande área
// 🐆 Descida de Bast — arremesso em arco + totem gigante rugindo no impacto
export class BastDescentEffect {
    constructor(x1, y1, x2, y2, aoeRadius, duration = 1000) {
        this.x1 = x1; this.y1 = y1;
        this.x2 = x2; this.y2 = y2;
        this.aoeRadius = aoeRadius;
        this.duration = duration;
        this.startTime = Date.now();
        this.isComplete = false;
        this.angle = Math.atan2(y2 - y1, x2 - x1);

        // Tamanho do totem: bem maior que a área de dano (transborda visualmente)
        this.headMaxSize = aoeRadius * 2.6;

        this.shards = [];
        const shardCount = 26;
        for (let i = 0; i < shardCount; i++) {
            const a = (Math.PI * 2 * i) / shardCount + Math.random() * 0.2;
            this.shards.push({ angle: a, speed: 110 + Math.random() * 160, size: 3 + Math.random() * 4, spin: Math.random() * Math.PI * 2 });
        }

        this.roarLines = [];
        for (let i = 0; i < 9; i++) {
            this.roarLines.push({ angle: -Math.PI / 2 + (Math.random() - 0.5) * 1.3, len: 60 + Math.random() * 50, jitter: (Math.random() - 0.5) * 0.3 });
        }

        this.embers = [];
        for (let i = 0; i < 20; i++) {
            this.embers.push({ angle: Math.random() * Math.PI * 2, dist: this.headMaxSize * (0.3 + Math.random() * 0.5), speed: 40 + Math.random() * 60, size: 2 + Math.random() * 3 });
        }

        this.cracks = [];
        const crackCount = 10;
        for (let i = 0; i < crackCount; i++) {
            const baseAngle = (Math.PI * 2 / crackCount) * i + Math.random() * 0.2;
            const segs = [];
            let a = baseAngle, len = 0;
            const totalLen = aoeRadius * (0.5 + Math.random() * 0.4);
            for (let s = 0; s < 3; s++) {
                a += (Math.random() - 0.5) * 0.5;
                len += totalLen / 3;
                segs.push({ angle: a, len });
            }
            this.cracks.push(segs);
        }
    }

    update(deltaTime) {
        if (Date.now() - this.startTime >= this.duration) this.isComplete = true;
    }

    _drawHead(ctx, size, jawOpen, alpha) {
        // size = largura total da cabeça | jawOpen 0-1 = abertura da mandíbula
        ctx.save();
        ctx.globalAlpha = alpha;

        const w = size, h = size * 0.82;

        // Auréola espectral atrás da cabeça
        const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.65);
        halo.addColorStop(0, 'rgba(168,85,247,0.55)');
        halo.addColorStop(0.6, 'rgba(124,58,237,0.25)');
        halo.addColorStop(1, 'rgba(124,58,237,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.65, 0, Math.PI * 2);
        ctx.fill();

        // Orelhas (triangulares, atrás da cabeça)
        ctx.fillStyle = '#4c1d95';
        ctx.shadowColor = '#7c3aed';
        ctx.shadowBlur = 18;
        [-1, 1].forEach(side => {
            ctx.beginPath();
            ctx.moveTo(side * w * 0.22, -h * 0.30);
            ctx.lineTo(side * w * 0.44, -h * 0.78);
            ctx.lineTo(side * w * 0.08, -h * 0.42);
            ctx.closePath();
            ctx.fill();
        });

        // ── MANDÍBULA INFERIOR (desenhada antes, fica "atrás/abaixo") ──
        ctx.save();
        ctx.translate(0, h * 0.06);
        ctx.rotate(jawOpen * 0.55); // abre pra baixo/frente
        const jawGrad = ctx.createLinearGradient(0, 0, 0, h * 0.42);
        jawGrad.addColorStop(0, '#5b21b6');
        jawGrad.addColorStop(1, '#2e1065');
        ctx.fillStyle = jawGrad;
        ctx.beginPath();
        ctx.moveTo(-w * 0.30, 0);
        ctx.quadraticCurveTo(0, h * 0.46, w * 0.30, 0);
        ctx.quadraticCurveTo(w * 0.16, h * 0.16, 0, h * 0.20);
        ctx.quadraticCurveTo(-w * 0.16, h * 0.16, -w * 0.30, 0);
        ctx.closePath();
        ctx.fill();
        // Presas inferiores
        ctx.fillStyle = '#f5e8ff';
        ctx.shadowColor = '#e9d5ff';
        ctx.shadowBlur = 10;
        [-1, 1].forEach(side => {
            ctx.beginPath();
            ctx.moveTo(side * w * 0.16, 2);
            ctx.lineTo(side * w * 0.12, -h * 0.16 * jawOpen - 4);
            ctx.lineTo(side * w * 0.08, 2);
            ctx.closePath();
            ctx.fill();
        });
        ctx.restore();

        // Brilho interno da boca (quando aberta)
        if (jawOpen > 0.05) {
            ctx.globalAlpha = alpha * jawOpen;
            const mouthGlow = ctx.createRadialGradient(0, h * 0.12, 0, 0, h * 0.12, w * 0.28 * jawOpen);
            mouthGlow.addColorStop(0, 'rgba(245,232,255,0.9)');
            mouthGlow.addColorStop(0.5, 'rgba(168,85,247,0.6)');
            mouthGlow.addColorStop(1, 'rgba(124,58,237,0)');
            ctx.fillStyle = mouthGlow;
            ctx.beginPath();
            ctx.arc(0, h * 0.12, w * 0.28 * jawOpen, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha;
        }

        // ── CRÂNIO / CABEÇA SUPERIOR ──
        const skullGrad = ctx.createRadialGradient(-w * 0.15, -h * 0.2, 0, 0, 0, w * 0.55);
        skullGrad.addColorStop(0, '#a855f7');
        skullGrad.addColorStop(0.55, '#6b21a8');
        skullGrad.addColorStop(1, '#3b0764');
        ctx.fillStyle = skullGrad;
        ctx.shadowColor = '#7c3aed';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.moveTo(-w * 0.32, -h * 0.02);
        ctx.quadraticCurveTo(-w * 0.36, -h * 0.42, 0, -h * 0.5);
        ctx.quadraticCurveTo(w * 0.36, -h * 0.42, w * 0.32, -h * 0.02);
        ctx.quadraticCurveTo(w * 0.30, h * 0.06, w * 0.16, h * 0.02);
        ctx.quadraticCurveTo(0, h * 0.10, -w * 0.16, h * 0.02);
        ctx.quadraticCurveTo(-w * 0.30, h * 0.06, -w * 0.32, -h * 0.02);
        ctx.closePath();
        ctx.fill();

        // Presas superiores (por cima da mandíbula, saindo do crânio)
        ctx.fillStyle = '#f5e8ff';
        ctx.shadowColor = '#e9d5ff';
        ctx.shadowBlur = 10;
        [-1, 1].forEach(side => {
            ctx.beginPath();
            ctx.moveTo(side * w * 0.14, h * 0.01);
            ctx.lineTo(side * w * 0.10, h * 0.20 * jawOpen + h * 0.05);
            ctx.lineTo(side * w * 0.06, h * 0.01);
            ctx.closePath();
            ctx.fill();
        });

        // Marcas tribais na testa (padrão wakandano)
        ctx.strokeStyle = '#e9d5ff';
        ctx.globalAlpha = alpha * 0.6;
        ctx.lineWidth = size * 0.008;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.44);
        ctx.lineTo(0, -h * 0.20);
        ctx.moveTo(-w * 0.10, -h * 0.30);
        ctx.lineTo(w * 0.10, -h * 0.30);
        ctx.stroke();
        ctx.globalAlpha = alpha;

        // Olhos (brilhantes, pupila em fenda)
        ctx.shadowColor = '#f5e8ff';
        ctx.shadowBlur = 16;
        [-1, 1].forEach(side => {
            ctx.fillStyle = '#f5e8ff';
            ctx.beginPath();
            ctx.ellipse(side * w * 0.16, -h * 0.20, w * 0.075, h * 0.05, side * 0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#1e1033';
            ctx.beginPath();
            ctx.ellipse(side * w * 0.16, -h * 0.20, w * 0.018, h * 0.045, side * 0.15, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.restore();
    }

    draw(ctx) {
        const progress = Math.min((Date.now() - this.startTime) / this.duration, 1);
        if (progress >= 1) return;

        ctx.save();

        // ═══ FASE 1 (0–26%): essência de Bast saltando em arco ═══
        const leapEnd = 0.26;
        if (progress < leapEnd) {
            const leapP = progress / leapEnd;
            const lx = this.x1 + (this.x2 - this.x1) * leapP;
            const ly = this.y1 + (this.y2 - this.y1) * leapP - Math.sin(leapP * Math.PI) * 26;

            ctx.globalAlpha = 0.55;
            ctx.strokeStyle = '#a855f7';
            ctx.shadowColor = '#7c3aed';
            ctx.shadowBlur = 14;
            ctx.lineWidth = 4;
            ctx.beginPath();
            const steps = 10;
            for (let i = 0; i <= steps; i++) {
                const t = (i / steps) * leapP;
                const tx = this.x1 + (this.x2 - this.x1) * t;
                const ty = this.y1 + (this.y2 - this.y1) * t - Math.sin(t * Math.PI) * 26;
                if (i === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
            }
            ctx.stroke();

            ctx.globalAlpha = 0.8;
            const orb = ctx.createRadialGradient(lx, ly, 0, lx, ly, 20);
            orb.addColorStop(0, '#f5e8ff');
            orb.addColorStop(0.5, '#a855f7');
            orb.addColorStop(1, 'rgba(124,58,237,0)');
            ctx.fillStyle = orb;
            ctx.beginPath();
            ctx.arc(lx, ly, 20, 0, Math.PI * 2);
            ctx.fill();
        }

        // ═══ FASE 2 (22–100%): impacto — totem gigante ═══
        if (progress >= 0.22) {
            const impactP = (progress - 0.22) / 0.78;

            // Clarão inicial
            const flash = Math.max(0, 1 - impactP * 5);
            if (flash > 0) {
                ctx.globalAlpha = flash;
                const fg = ctx.createRadialGradient(this.x2, this.y2, 0, this.x2, this.y2, this.aoeRadius);
                fg.addColorStop(0, '#ffffff');
                fg.addColorStop(0.4, '#e9d5ff');
                fg.addColorStop(1, 'rgba(124,58,237,0)');
                ctx.fillStyle = fg;
                ctx.beginPath();
                ctx.arc(this.x2, this.y2, this.aoeRadius, 0, Math.PI * 2);
                ctx.fill();
            }

            // Rachaduras no chão
            const crackGrow = Math.min(1, impactP * 2.2);
            const crackFade = Math.max(0, 1 - impactP * 0.85);
            if (crackFade > 0) {
                ctx.globalAlpha = crackFade * 0.7;
                ctx.strokeStyle = '#c084fc';
                ctx.shadowColor = '#a855f7';
                ctx.shadowBlur = 8;
                ctx.lineWidth = 2;
                this.cracks.forEach(segs => {
                    ctx.beginPath();
                    ctx.moveTo(this.x2, this.y2);
                    segs.forEach(seg => {
                        const l = seg.len * crackGrow;
                        ctx.lineTo(this.x2 + Math.cos(seg.angle) * l, this.y2 + Math.sin(seg.angle) * l);
                    });
                    ctx.stroke();
                });
            }

            // ── Cabeça gigante: cresce com leve overshoot, depois ruge, depois some ──
            const growEnd = 0.22;      // materialização
            const roarStart = 0.16, roarPeak = 0.34, roarEnd = 0.55; // abertura da mandíbula
            const fadeStart = 0.62;

            let growP = Math.min(1, impactP / growEnd);
            // easeOutBack simplificado (overshoot leve)
            const overshoot = 1.5;
            growP = 1 + (overshoot + 1) * Math.pow(growP - 1, 3) + overshoot * Math.pow(growP - 1, 2);
            growP = Math.max(0, growP);

            let jawOpen;
            if (impactP < roarStart) jawOpen = 0;
            else if (impactP < roarPeak) jawOpen = (impactP - roarStart) / (roarPeak - roarStart);
            else if (impactP < roarEnd) jawOpen = 1 - ((impactP - roarPeak) / (roarEnd - roarPeak)) * 0.3;
            else jawOpen = 0.7 - Math.min(0.7, ((impactP - roarEnd) / (1 - roarEnd)) * 0.7);

            const headAlpha = impactP < fadeStart ? 1 : Math.max(0, 1 - (impactP - fadeStart) / (1 - fadeStart));

            if (headAlpha > 0 && growP > 0) {
                ctx.save();
                ctx.translate(this.x2, this.y2 - this.headMaxSize * 0.18);
                this._drawHead(ctx, this.headMaxSize * Math.min(growP, 1.15), jawOpen, headAlpha * 0.9);
                ctx.restore();
            }

            // Linhas de rugido saindo da boca (sincronizadas com o pico da mandíbula)
            if (jawOpen > 0.5) {
                const roarAlpha = (jawOpen - 0.5) * 2 * headAlpha;
                ctx.globalAlpha = roarAlpha * 0.55;
                ctx.strokeStyle = '#e9d5ff';
                ctx.shadowColor = '#c084fc';
                ctx.shadowBlur = 10;
                ctx.lineWidth = 2;
                const mouthY = this.y2 - this.headMaxSize * 0.18 + this.headMaxSize * 0.12;
                this.roarLines.forEach(rl => {
                    ctx.beginPath();
                    ctx.moveTo(this.x2, mouthY);
                    const midX = this.x2 + Math.cos(rl.angle) * rl.len * 0.5;
                    const midY = mouthY + Math.sin(rl.angle) * rl.len * 0.5;
                    const endX = this.x2 + Math.cos(rl.angle + rl.jitter) * rl.len * jawOpen;
                    const endY = mouthY + Math.sin(rl.angle + rl.jitter) * rl.len * jawOpen;
                    ctx.quadraticCurveTo(midX, midY, endX, endY);
                    ctx.stroke();
                });
            }

            // Ondas de choque — disparadas junto com o pico do rugido
            const shockDelays = [roarPeak - 0.02, roarPeak + 0.06, roarPeak + 0.16];
            shockDelays.forEach((delay, idx) => {
                const p = Math.max(0, Math.min(1, (impactP - delay) / (1 - delay)));
                if (p <= 0 || p >= 1) return;
                const r = this.aoeRadius * 1.3 * p;
                ctx.globalAlpha = (1 - p) * (idx === 0 ? 0.85 : 0.4);
                ctx.strokeStyle = idx === 1 ? '#22d3ee' : '#7c3aed';
                ctx.lineWidth = idx === 0 ? 5 : 2.5;
                ctx.shadowColor = '#a855f7';
                ctx.shadowBlur = 20;
                ctx.beginPath();
                ctx.arc(this.x2, this.y2, r, 0, Math.PI * 2);
                ctx.stroke();
            });

            // Brasas espectrais subindo ao redor da cabeça
            const emberStart = 0.5;
            if (impactP > emberStart) {
                const emberP = (impactP - emberStart) / (1 - emberStart);
                ctx.shadowColor = '#a855f7';
                ctx.shadowBlur = 6;
                this.embers.forEach(e => {
                    const ex = this.x2 + Math.cos(e.angle) * e.dist;
                    const ey = (this.y2 - this.headMaxSize * 0.15) + Math.sin(e.angle) * e.dist * 0.5 - e.speed * emberP;
                    const alpha = Math.max(0, 1 - emberP) * 0.7;
                    if (alpha <= 0) return;
                    ctx.globalAlpha = alpha;
                    ctx.fillStyle = Math.random() > 0.5 ? '#c084fc' : '#f5d0fe';
                    ctx.beginPath();
                    ctx.arc(ex, ey, e.size, 0, Math.PI * 2);
                    ctx.fill();
                });
            }

            // Estilhaços voando no chão (impacto físico)
            ctx.shadowColor = '#c084fc';
            ctx.shadowBlur = 10;
            this.shards.forEach(shard => {
                const d = shard.speed * Math.min(1, impactP * 1.4);
                const alpha = Math.max(0, 1 - impactP * 1.1);
                if (alpha <= 0) return;
                const sx = this.x2 + Math.cos(shard.angle) * d;
                const sy = this.y2 + Math.sin(shard.angle) * d;
                ctx.save();
                ctx.translate(sx, sy);
                ctx.rotate(shard.spin + impactP * 6);
                ctx.globalAlpha = alpha;
                ctx.fillStyle = '#e9d5ff';
                ctx.beginPath();
                ctx.moveTo(0, -shard.size); ctx.lineTo(shard.size * 0.6, 0);
                ctx.lineTo(0, shard.size); ctx.lineTo(-shard.size * 0.6, 0);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            });
        }

        ctx.restore();
    }
}