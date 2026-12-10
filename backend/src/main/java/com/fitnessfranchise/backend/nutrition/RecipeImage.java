package com.fitnessfranchise.backend.nutrition;

import java.awt.Color;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import javax.imageio.ImageIO;
import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

final class RecipeImage {
    private RecipeImage() {}
    static byte[] normalize(MultipartFile file) {
        if(file.isEmpty() || file.getSize()>5L*1024*1024) throw invalid();
        try(var input=ImageIO.createImageInputStream(new ByteArrayInputStream(file.getBytes()))) {
            var readers=ImageIO.getImageReaders(input);
            if(!readers.hasNext()) throw invalid();
            var reader=readers.next();
            try {
                String format=reader.getFormatName();
                if(!format.equalsIgnoreCase("jpeg") && !format.equalsIgnoreCase("png")) throw invalid();
                reader.setInput(input,true,true);
                int width=reader.getWidth(0),height=reader.getHeight(0);
                if(width<=0 || height<=0 || (long)width*height>24_000_000) throw invalid();
                var source=reader.read(0);
                double scale=Math.min(1,1024.0/Math.max(width,height));
                var image=new BufferedImage(Math.max(1,(int)(width*scale)),Math.max(1,(int)(height*scale)),BufferedImage.TYPE_INT_RGB);
                var graphics=image.createGraphics();
                try {
                    graphics.setColor(Color.WHITE);graphics.fillRect(0,0,image.getWidth(),image.getHeight());
                    graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION,RenderingHints.VALUE_INTERPOLATION_BICUBIC);
                    graphics.drawImage(source,0,0,image.getWidth(),image.getHeight(),null);
                } finally {graphics.dispose();}
                var output=new ByteArrayOutputStream();
                if(!ImageIO.write(image,"jpeg",output)) throw invalid();
                return output.toByteArray();
            } finally {reader.dispose();}
        } catch(java.io.IOException | IllegalArgumentException ex) {throw invalid();}
    }
    private static ResponseStatusException invalid() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,"Choisissez une image JPG ou PNG valide, de 5 Mo et 24 mégapixels maximum.");
    }
}
