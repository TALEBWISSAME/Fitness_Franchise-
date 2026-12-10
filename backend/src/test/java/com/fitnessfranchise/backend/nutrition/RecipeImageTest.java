package com.fitnessfranchise.backend.nutrition;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;
import static org.assertj.core.api.Assertions.*;

class RecipeImageTest {
    @Test void convertsRealPngToBoundedJpeg() throws Exception {
        var output=new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(2000,1000,BufferedImage.TYPE_INT_RGB),"png",output);
        byte[] normalized=RecipeImage.normalize(new MockMultipartFile("photo","fictif.png","image/png",output.toByteArray()));
        assertThat(normalized[0] & 255).isEqualTo(255);assertThat(normalized[1] & 255).isEqualTo(216);
        var image=ImageIO.read(new ByteArrayInputStream(normalized));
        assertThat(image.getWidth()).isEqualTo(1024);assertThat(image.getHeight()).isEqualTo(512);
    }
    @Test void rejectsFakeImagesEmptyFilesAndOversizedUploads() {
        for(var file:new MockMultipartFile[]{
            new MockMultipartFile("photo","faux.jpg","image/jpeg","<svg/>".getBytes()),
            new MockMultipartFile("photo","vide.png","image/png",new byte[0]),
            new MockMultipartFile("photo","grand.jpg","image/jpeg",new byte[5*1024*1024+1])})
            assertThatThrownBy(()->RecipeImage.normalize(file)).isInstanceOf(ResponseStatusException.class);
    }
}
