const fs = require('fs');
const filePath = './apps/api/src/modules/evidence/evidence.service.ts';
let content = fs.readFileSync(filePath, 'utf8');

// Fix the update method
const oldCode = `        // Update evidence
        await this.evidenceRepository.update(evidence.id, {
          status: newStatus,
          payload: { ...evidence.payload, aiResult },
        });`;

const newCode = `        // Update evidence
        evidence.status = newStatus;
        evidence.payload = { ...evidence.payload, aiResult };
        await this.evidenceRepository.save(evidence);`;

content = content.replace(oldCode, newCode);
fs.writeFileSync(filePath, content);
console.log('Fixed evidence.service.ts');
