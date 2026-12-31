// champion_lock_system.js - Sistema de Bloqueio de Champions

export class ChampionLockSystem {
    constructor(gameManager) {
        this.gameManager = gameManager;
        
        // ðŸ"' Champions bloqueados por padrão
       this.lockedChampions = {

    wanda: {
        unlockPhase: 2,
        unlockMessage: 'Complete a Fase 2!',
        icon: './assets_img/Scarlet_Witch.jpg',
        name: 'Wanda'
    },
    noturno: {
        unlockPhase: 2,
        unlockMessage: 'Complete a Fase 2!',
        icon: './assets_img/Noturno.jpg',
        name: 'Noturno'
    },

    nickfury: {
        unlockPhase: 5,
        unlockMessage: 'Derrote Nick Fury na Fase 5!',
        icon: './assets_img/Nick_Fury.webp',
        name: 'Nick Fury'
    },
    karolinadean: {
        unlockPhase: 5,
        unlockMessage: 'Complete a Fase 5!',
        icon: './assets_img/karolina_dean.webp',
        name: 'Karolina Dean'
    },

    blackwidow: {
        unlockPhase: 5,
        unlockMessage: 'Complete a Fase 5!',
        icon: './assets_img/black_widow.webp',
        name: 'Viúva Negra'
    },

    baronzemo: {
        unlockPhase: 10,
        unlockMessage: 'Derrote o Barão Zemo na Fase 10!',
        icon: './assets_img/Baron_Zemo.jpg',
        name: 'Barão Zemo'
    },

    pantera: {
        unlockPhase: 10,
        unlockMessage: 'Derrote o boss da Fase 10!',
        icon: './assets_img/pantera_negra.jpg',
        name: 'Pantera Negra'
    },
 
    magneto: {
        unlockPhase: 15,
        unlockMessage: 'Derrote Magneto na Fase 15!',
        icon: './assets_img/Magneto_28.webp',
        name: 'Magneto'
    },
    jeangrey: {
        unlockPhase: 15,
        unlockMessage: 'Complete a Fase 15!',
        icon: './assets_img/jean_grey.webp',
        name: 'Jean Grey'
    },
    gambit: {
        unlockPhase: 15,
        unlockMessage: 'Complete a Fase 15!',
        icon: './assets_img/gambit.webp',
        name: 'Gambit'
    },
    betaraybill: {
        unlockPhase: 20,
        unlockMessage: 'Derrote o boss da Fase 20!',
        icon: './assets_img/beta_ray_bill.webp',
        name: 'Beta Ray Bill'
    },
    heimdall: {
        unlockPhase: 20,
        unlockMessage: 'Complete a Fase 20!',
        icon: './assets_img/heimdall.webp',
        name: 'Heimdall'
    },

    invisiblewoman: {
        unlockPhase: 25,
        unlockMessage: 'Complete a Fase 25!',
        icon: './assets_img/invisible_woman1.png',
        name: 'Mulher Invisível'
    },
    tochahumana: {
        unlockPhase: 25,
        unlockMessage: 'Complete a Fase 25!',
        icon: './assets_img/tochahumana_icon.png',
        name: 'Tocha Humana'
    },
    herbie: {
        unlockPhase: 25,
        unlockMessage: 'Complete a Fase 25!',
        icon: './assets_img/herbie.webp',
        name: 'Herbie'
    },
    infinityultron: {
        unlockPhase: 30,
        unlockMessage: 'Derrote o boss da Fase 30!',
        icon: './assets_img/Infinity_Ultron.jpg',
        name: 'Infinity Ultron'
    },
    gwenpool: {
        unlockPhase: 30,
        unlockMessage: 'Complete a Fase 30!',
        icon: './assets_img/Gwenpool.webp',
        name: 'Gwenpool'
    },
};
        
        // Carrega desbloqueios do localStorage
        this.loadUnlocks();
        
        console.log('Sistema de Bloqueio inicializado');
    }
    
    // ðŸ'¾ Carrega desbloqueios salvos
    loadUnlocks() {
        const saved = localStorage.getItem('unlockedChampions');
        if (saved) {
            try {
                this.unlockedChampions = JSON.parse(saved);
                console.log('âœ… Champions desbloqueados carregados:', this.unlockedChampions);
            } catch (e) {
                this.unlockedChampions = [];
            }
        } else {
            this.unlockedChampions = [];
        }
    }
    
    // ðŸ'¾ Salva desbloqueios
    saveUnlocks() {
        localStorage.setItem('unlockedChampions', JSON.stringify(this.unlockedChampions));
        console.log('Progresso salvo:', this.unlockedChampions);
    }
    
    // âœ… Verifica se champion está bloqueado
    isLocked(championType) {
        // Se não está na lista de bloqueados, está desbloqueado
        if (!this.lockedChampions[championType]) {
            return false;
        }
        
        // Se está na lista de desbloqueados, não está mais bloqueado
        return !this.unlockedChampions.includes(championType);
    }
    
    // ðŸ"" Desbloqueia champion
    unlock(championType) {
        if (!this.unlockedChampions.includes(championType)) {
            this.unlockedChampions.push(championType);
            this.saveUnlocks();
            
            const data = this.lockedChampions[championType];
            if (data) {
                this.showUnlockAnimation(championType, data);
            }
            
            console.log(`ðŸ"" ${championType} desbloqueado!`);
            return true;
        }
        return false;
    }

    // 🔒 Rebloqueio temporário (morte heroica do Bill)
    lockTemporary(championType, wavesLeft) {
        this.unlockedChampions = this.unlockedChampions.filter(c => c !== championType);
        this.saveUnlocks();
        if (!this._temporaryLocks) this._temporaryLocks = {};
        this._temporaryLocks[championType] = wavesLeft;
        console.log(`🔒 ${championType} rebloqueado por ${wavesLeft} waves`);
    }

    // Chamado ao fim de cada wave para decrementar locks temporários
    onWaveComplete() {
        if (!this._temporaryLocks) return;
        for (const type of Object.keys(this._temporaryLocks)) {
            this._temporaryLocks[type]--;
            if (this._temporaryLocks[type] <= 0) {
                delete this._temporaryLocks[type];
                if (!this.unlockedChampions.includes(type)) {
                    this.unlockedChampions.push(type);
                    this.saveUnlocks();
                }
                const data = this.lockedChampions[type];
                if (data && this.gameManager?.showUI) {
                    this.gameManager.showUI(`⚡ ${data.name} pode ser comprado novamente!`, 'info');
                }
                setTimeout(() => {
                    this.gameManager?.populateChampionMenu?.();
                    this.gameManager?.pauseMenu?.populateHeroGallery?.();
                }, 300);
            }
        }
    }

    // isLocked sobrescrito para incluir locks temporários
    isLocked(championType) {
        if (!this.lockedChampions[championType]) return false;
        if (this._temporaryLocks?.[championType] > 0) return true;
        return !this.unlockedChampions.includes(championType);
    }

showUnlockAnimation(championType, data) {
        // ✅ USA O NOVO SISTEMA DE CAPA DE HQ
        this.gameManager.createUnlockEffect(championType);
        
        // 📣 Mensagem adicional
        setTimeout(() => {
            this.gameManager.showUI(
                `🎉 ${data.name} adicionado à sua coleção!`,
                'success'
            );
        }, 4500);
        
        // 🔄 Atualiza menu do jogo E hall de heróis
        setTimeout(() => {
            this.gameManager.populateChampionMenu();

            // ✅ Atualiza o hall de heróis se estiver aberto
            const pauseMenu = this.gameManager.pauseMenu;
            if (pauseMenu && typeof pauseMenu.populateHeroGallery === 'function') {
                pauseMenu.populateHeroGallery();
            }
        }, 5000);
    }
    
    // ðŸ–¼ï¸ Renderiza ícone bloqueado
    renderLockedIcon(ctx, x, y, width, height, championData) {
        ctx.save();
        
        // ===============================
        // FUNDO ESCURECIDO
        // ===============================
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(x, y, width, height);
        
        // ===============================
        // IMAGEM DO CHAMPION (ESCURECIDA)
        // ===============================
        ctx.globalAlpha = 0.3;
        
        const img = new Image();
        img.src = championData.icon;
        if (img.complete) {
            ctx.drawImage(img, x, y, width, height);
        }
        
        ctx.globalAlpha = 1;
        
        // ===============================
        // CADEADO GRANDE NO CENTRO
        // ===============================
        const lockSize = 40;
        const lockX = x + width / 2;
        const lockY = y + height / 2;
        
        // Corpo do cadeado
        ctx.fillStyle = 'rgba(50, 50, 50, 0.95)';
        ctx.strokeStyle = 'rgba(200, 200, 200, 0.8)';
        ctx.lineWidth = 3;
        
        ctx.beginPath();
        ctx.roundRect(lockX - lockSize/2, lockY - lockSize/4, lockSize, lockSize/1.5, 5);
        ctx.fill();
        ctx.stroke();
        
        // Arco do cadeado
        ctx.strokeStyle = 'rgba(200, 200, 200, 0.8)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(lockX, lockY - lockSize/4, lockSize/3, Math.PI, 0, true);
        ctx.stroke();
        
        // Buraco da fechadura
        ctx.fillStyle = 'rgba(255, 215, 0, 0.9)';
        ctx.beginPath();
        ctx.arc(lockX, lockY + 2, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillRect(lockX - 2, lockY + 2, 4, 8);
        
        // ===============================
        // BRILHO DO CADEADO
        // ===============================
        const glowSize = lockSize + Math.sin(Date.now() / 300) * 5;
        const gradient = ctx.createRadialGradient(lockX, lockY, 0, lockX, lockY, glowSize);
        gradient.addColorStop(0, 'rgba(255, 215, 0, 0.3)');
        gradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(lockX, lockY, glowSize, 0, Math.PI * 2);
        ctx.fill();
        
        // ===============================
        // TEXTO "BLOQUEADO"
        // ===============================
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'black';
        ctx.shadowBlur = 5;
        ctx.fillText('BLOQUEADO', lockX, y + height - 10);
        ctx.shadowBlur = 0;
        
        // ===============================
        // BORDA VERMELHA
        // ===============================
        ctx.strokeStyle = 'rgba(200, 0, 0, 0.8)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, width, height);
        
        ctx.restore();
    }
}