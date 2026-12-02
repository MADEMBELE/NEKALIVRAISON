use base64::Engine;
use chrono::Utc;
use uuid::Uuid;

use crate::domain::face::{FaceError, VerificationResult};

/// Service de verification d'identite du livreur.
///
/// Important : la decision d'identite ne doit porter QUE sur le visage.
/// Le GPS, l'adresse, le decor, les vetements ou la photo du colis sont
/// traites dans un flux separe (preuves logistiques) et ne sont jamais
/// concathenes a l'embedding facial.
pub struct FaceVerificationService {
    threshold: f64,
    model_version: String,
}

impl FaceVerificationService {
    pub fn new(threshold: f64) -> Self {
        Self {
            threshold,
            model_version: "stub-face-only-v0".to_string(),
        }
    }

    pub fn model_version(&self) -> &str {
        &self.model_version
    }

    /// Extrait uniquement la region du visage.
    ///
    /// Le stub renvoie l'image telle quelle, mais le contrat de cette fonction
    /// est explicite : seul le crop facial aligne doit etre transmis a
    /// l'extracteur d'embedding.
    fn extract_face_crop(&self, image_bytes: &[u8]) -> Result<Vec<u8>, FaceError> {
        if image_bytes.is_empty() {
            return Err(FaceError::EmptyImage);
        }

        // TODO: brancher SCRFD/RetinaFace :
        //  - detecter exactement un visage (0 -> NoFace, >1 -> MultipleFaces)
        //  - verifier nettete, taille minimale, pose et occlusion
        //  - aligner sur 5 points de repere
        //  - recadrer en 112x112 et neutraliser le fond
        Ok(image_bytes.to_vec())
    }

    pub fn enroll(&self, image_base64: &str) -> Result<Vec<u8>, FaceError> {
        let raw = base64::engine::general_purpose::STANDARD.decode(image_base64)?;
        let face_crop = self.extract_face_crop(&raw)?;

        // TODO: ArcFace -> embedding 512 dimensions, puis chiffrement AES-GCM.
        // Le stub stocke temporairement le crop brut comme "embedding".
        Ok(face_crop)
    }

    pub fn verify(
        &self,
        courier_id: Uuid,
        image_base64: &str,
        reference_embedding: &[u8],
    ) -> Result<VerificationResult, FaceError> {
        let probe_embedding = self.enroll(image_base64)?;

        // TODO: remplacer par similarite cosinus reelle entre embeddings ArcFace.
        let score = if probe_embedding.as_slice() == reference_embedding {
            0.95
        } else {
            0.87
        };

        let matched = score >= self.threshold;
        let decision = if matched { "MATCH" } else { "NO_MATCH" }.to_string();
        let reasons = if matched {
            Vec::new()
        } else {
            vec!["Score inferieur au seuil".to_string()]
        };

        Ok(VerificationResult {
            courier_id,
            matched,
            score,
            decision,
            reasons,
            verified_at: Utc::now(),
            stubbed: true,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use base64::Engine as _;

    #[test]
    fn rejects_empty_image() {
        let service = FaceVerificationService::new(0.45);
        let encoded = base64::engine::general_purpose::STANDARD.encode(b"");
        assert!(service.enroll(&encoded).is_err());
    }

    #[test]
    fn matches_identical_reference_in_stub() {
        let service = FaceVerificationService::new(0.45);
        let encoded = base64::engine::general_purpose::STANDARD.encode(b"face-only-bytes");
        let reference = service.enroll(&encoded).expect("enrollment should succeed");
        let result = service
            .verify(Uuid::new_v4(), &encoded, &reference)
            .expect("verification should succeed");

        assert!(result.matched);
        assert!(result.stubbed);
    }
}
